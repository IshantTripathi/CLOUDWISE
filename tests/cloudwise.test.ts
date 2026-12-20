import { describe, expect, it, afterAll } from 'vitest';
import {
  calculateOnDemandIaas,
  calculateOnPremise,
  calculateOptimalMixedPlan,
  calculatePaaS,
  calculateRequiredInstances,
  calculateReservedIaas,
  calculateSaaS,
  compareMonthlyCosts,
} from '@/lib/cost-calculator';
import { simulateElasticity } from '@/lib/elasticity-simulator';
import { recommendCloudModels } from '@/lib/recommendation';
import { workloadInputSchema, uuidSchema } from '@/lib/validation';
import {
  createScenario,
  deleteScenario,
  getScenarioById,
  listScenarios,
  updateScenario,
} from '@/lib/scenarios-repo';
import { resetPoolForTests } from '@/lib/db';
import { WorkloadInput } from '@/types/cloudwise';

const flatWorkload: WorkloadInput = {
  name: 'Unit Test Flat App',
  description: 'Constant 140 req/s traffic',
  users: 100,
  avgRps: 140,
  storageGb: 100,
  dataTransferOutGb: 200,
  needsOsControl: false,
  dataOnCampus: false,
  workloadType: 'custom_web_app',
  preferredVmSize: 'medium',
  hourlyTraffic: Array(24).fill(140),
};

describe('1. Instance Sizing & Minimum Enforcement', () => {
  it('enforces minimum 1 instance even at 0 req/s', () => {
    expect(calculateRequiredInstances(0, 100)).toBe(1);
    expect(calculateRequiredInstances(-10, 200)).toBe(1);
  });

  it('calculates exact ceiling using 70% target utilization', () => {
    // Small: 100 * 0.7 = 70 req/s per VM
    expect(calculateRequiredInstances(70, 100)).toBe(1);
    expect(calculateRequiredInstances(71, 100)).toBe(2);
    // Medium: 200 * 0.7 = 140 req/s per VM
    expect(calculateRequiredInstances(140, 200)).toBe(1);
    expect(calculateRequiredInstances(141, 200)).toBe(2);
    // Large: 400 * 0.7 = 280 req/s per VM
    expect(calculateRequiredInstances(280, 400)).toBe(1);
    expect(calculateRequiredInstances(281, 400)).toBe(2);
    // Very high traffic
    expect(calculateRequiredInstances(14000, 200)).toBe(100);
  });
});

describe('2. ABES Cloud Rate Card Cost Calculations', () => {
  it('computes On-Demand IaaS with separate compute, storage, and transfer', () => {
    // 140 req/s on Medium (200 * 0.7 = 140) => 1 VM * 720 hrs * ₹8 = ₹5,760
    // Storage: 100 * ₹2 = ₹200; Transfer: 200 * ₹5 = ₹1,000; Total = ₹6,960
    const res = calculateOnDemandIaas(flatWorkload, 'medium');
    expect(res.computeCostInr).toBe(5760);
    expect(res.storageCostInr).toBe(200);
    expect(res.transferCostInr).toBe(1000);
    expect(res.totalMonthlyCostInr).toBe(6960);
  });

  it('computes Reserved IaaS with 40% discount across all 720 hours', () => {
    // 1 VM * 720 hrs * (₹8 * 0.6) = ₹3,456 compute + ₹200 storage + ₹1,000 transfer = ₹4,656
    const res = calculateReservedIaas(flatWorkload, 'medium');
    expect(res.computeCostInr).toBe(3456);
    expect(res.totalMonthlyCostInr).toBe(4656);
  });

  it('computes PaaS at ₹6/hr and 150 req/s capacity', () => {
    // 150 * 0.7 = 105 req/s effective => ceil(140 / 105) = 2 instances
    // 2 * 720 * ₹6 = ₹8,640 compute + ₹200 storage + ₹1,000 transfer = ₹9,840
    const res = calculatePaaS(flatWorkload);
    expect(res.computeCostInr).toBe(8640);
    expect(res.totalMonthlyCostInr).toBe(9840);
  });

  it('computes SaaS at ₹150/user/month', () => {
    const res = calculateSaaS(flatWorkload);
    expect(res.computeCostInr).toBe(15000);
    expect(res.storageCostInr).toBe(0);
    expect(res.transferCostInr).toBe(0);
    expect(res.totalMonthlyCostInr).toBe(15000);
  });

  it('computes On-Premise at ₹2,40,000/36 depreciation + ₹3,000/month upkeep', () => {
    // 140 req/s fits in 1 server (400 * 0.7 = 280 req/s)
    // 240000 / 36 + 3000 = 6666.666... + 3000 = 9666.67
    const res = calculateOnPremise(flatWorkload);
    expect(res.computeCostInr).toBe(9666.67);
    expect(res.totalMonthlyCostInr).toBe(9666.67);
  });

  it('finds optimal Mixed IaaS Plan cheaper than or equal to pure On-Demand and pure Reserved', () => {
    const spiky: WorkloadInput = {
      ...flatWorkload,
      hourlyTraffic: [
        50, 50, 50, 50, 50, 50, 50, 50, 140, 140, 280, 420,
        420, 280, 140, 140, 140, 140, 50, 50, 50, 50, 50, 50,
      ],
    };
    const comparison = compareMonthlyCosts(spiky);
    const mixed = calculateOptimalMixedPlan(spiky, 'medium');
    const matchingOnDemand = comparison.iaasAllSizes.onDemand[mixed.vmSize];
    const matchingReserved = comparison.iaasAllSizes.reserved[mixed.vmSize];

    expect(mixed.totalMonthlyCostInr).toBeLessThanOrEqual(matchingOnDemand.totalMonthlyCostInr);
    expect(mixed.totalMonthlyCostInr).toBeLessThanOrEqual(matchingReserved.totalMonthlyCostInr);
  });
});

describe('3. Elasticity Simulator & 1-Hour Scale-Up Delay', () => {
  it('simulates all 24 hours, enforces 1-hour scale-up delay, and detects SLA breaches', () => {
    // Medium VM: 140 req/s effective per VM
    // Hours 0-1: 50 req/s (1 VM)
    // Hour 2: jumps to 300 req/s (needs 3 VMs) -> only 1 available -> SLA BREACH at hour 2
    // Hour 3: stays 300 req/s (needs 3 VMs) -> 3 now available after 1-hr delay -> Healthy
    // Hour 4: jumps to 500 req/s (needs 4 VMs) -> only 3 available -> SLA BREACH at hour 4
    // Hours 5-23: 50 req/s (needs 1 VM) -> scales down cleanly
    const traffic = [
      50, 50, 300, 300, 500,
      ...Array(19).fill(50),
    ];

    const sim = simulateElasticity(traffic, 'medium');
    expect(sim.hourlyData).toHaveLength(24);
    expect(sim.hourlyData[2].requiredInstances).toBe(3);
    expect(sim.hourlyData[2].availableInstances).toBe(1);
    expect(sim.hourlyData[2].isSlaBreach).toBe(true);

    expect(sim.hourlyData[3].requiredInstances).toBe(3);
    expect(sim.hourlyData[3].availableInstances).toBe(3);
    expect(sim.hourlyData[3].isSlaBreach).toBe(false);

    expect(sim.hourlyData[4].requiredInstances).toBe(4);
    expect(sim.hourlyData[4].availableInstances).toBe(3);
    expect(sim.hourlyData[4].isSlaBreach).toBe(true);

    expect(sim.slaBreachHours).toEqual([2, 4]);
    expect(sim.slaBreachHoursCount).toBe(2);
    expect(sim.overProvisioningWastePct).toBeGreaterThan(0);
    expect(sim.monthlyMoneySavedInr).toBeGreaterThan(0);
  });

  it('never drops below 1 instance even with all-zero traffic', () => {
    const sim = simulateElasticity(Array(24).fill(0), 'small');
    expect(sim.hourlyData.every((h) => h.requiredInstances >= 1 && h.availableInstances >= 1)).toBe(
      true
    );
    expect(sim.slaBreachHoursCount).toBe(0);
  });
});

describe('4. Cloud Recommendation Engine & Conflict Priority', () => {
  it('recommends IaaS when OS-level control is required (even if SaaS workload selected)', () => {
    const rec = recommendCloudModels({
      ...flatWorkload,
      needsOsControl: true,
      workloadType: 'ready_made_saas',
    });
    expect(rec.serviceModel).toBe('IaaS');
    expect(rec.conflictNotes.length).toBeGreaterThan(0);
  });

  it('recommends SaaS for ready-made business app without OS control or campus residency', () => {
    const rec = recommendCloudModels({
      ...flatWorkload,
      needsOsControl: false,
      dataOnCampus: false,
      workloadType: 'ready_made_saas',
    });
    expect(rec.serviceModel).toBe('SaaS');
    expect(rec.deploymentModel).toBe('Public Cloud');
  });

  it('resolves conflict when SaaS is requested with campus-only data requirement', () => {
    const rec = recommendCloudModels({
      ...flatWorkload,
      needsOsControl: false,
      dataOnCampus: true,
      workloadType: 'ready_made_saas',
    });
    expect(rec.serviceModel).toBe('PaaS');
    expect(rec.deploymentModel).toBe('Private Cloud');
    expect(rec.conflictNotes.length).toBeGreaterThan(0);
  });

  it('recommends Hybrid Cloud when data is on campus and traffic is bursty', () => {
    const burstTraffic = [
      ...Array(20).fill(20),
      300, 400, 350, 200,
    ];
    const rec = recommendCloudModels({
      ...flatWorkload,
      dataOnCampus: true,
      hourlyTraffic: burstTraffic,
    });
    expect(rec.deploymentModel).toBe('Hybrid Cloud');
  });

  it('recommends Community Cloud for shared academic ERP with cloud allowed', () => {
    const rec = recommendCloudModels({
      ...flatWorkload,
      users: 500,
      dataOnCampus: false,
      workloadType: 'erp_portal',
    });
    expect(rec.deploymentModel).toBe('Community Cloud');
  });
});

describe('5. API Input Validation Edge Cases', () => {
  it('rejects missing traffic hours (not length 24)', () => {
    const parsed = workloadInputSchema.safeParse({
      ...flatWorkload,
      hourlyTraffic: [10, 20, 30],
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects 0 users or negative storage', () => {
    const parsed = workloadInputSchema.safeParse({
      ...flatWorkload,
      users: 0,
      storageGb: -5,
    });
    expect(parsed.success).toBe(false);
  });

  it('rejects invalid scenario UUIDs', () => {
    expect(uuidSchema.safeParse('not-a-uuid').success).toBe(false);
  });
});

describe('6. PostgreSQL Scenario CRUD & Error Handling', () => {
  const originalDbUrl = process.env.DATABASE_URL;

  afterAll(async () => {
    process.env.DATABASE_URL = originalDbUrl;
    await resetPoolForTests();
  });

  it('persists, reads, updates, lists, and deletes a scenario in PostgreSQL', async () => {
    if (!process.env.DATABASE_URL) {
      return;
    }

    const created = await createScenario({
      ...flatWorkload,
      name: 'Vitest Persisted Scenario',
    });
    expect(created.id).toBeTruthy();
    expect(created.name).toBe('Vitest Persisted Scenario');

    const fetched = await getScenarioById(created.id);
    expect(fetched?.id).toBe(created.id);
    expect(fetched?.estimate.costComparison.options).toHaveLength(5);

    const updated = await updateScenario(created.id, {
      name: 'Vitest Updated Scenario',
      description: 'Updated description',
    });
    expect(updated?.name).toBe('Vitest Updated Scenario');

    const all = await listScenarios();
    expect(all.some((s) => s.id === created.id)).toBe(true);

    const deleted = await deleteScenario(created.id);
    expect(deleted).toBe(true);

    const missing = await getScenarioById(created.id);
    expect(missing).toBeNull();
  });

  it('throws clear DatabaseConfigError when DATABASE_URL is missing', async () => {
    await resetPoolForTests();
    delete process.env.DATABASE_URL;
    await expect(listScenarios()).rejects.toThrow(/DATABASE_URL/i);
    process.env.DATABASE_URL = originalDbUrl;
    await resetPoolForTests();
  });
});
