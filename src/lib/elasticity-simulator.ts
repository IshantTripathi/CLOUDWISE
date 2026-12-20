import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  VmSizeKey,
} from '@/config/cloudwise.config';
import {
  ElasticityHourPoint,
  ElasticitySimulationResult,
} from '@/types/cloudwise';
import { calculateRequiredInstances } from './cost-calculator';

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * 24-Hour Elasticity Simulator
 * System parameters (from cloudwise.config.ts):
 * - Target utilization: 70%
 * - Minimum instances: 1 at every hour
 * - Scale-up delay: 1 hour (newly requested instances serve traffic only from the next hour)
 */
export function simulateElasticity(
  hourlyTraffic: number[],
  vmSize: VmSizeKey = 'medium'
): ElasticitySimulationResult {
  const vm = ABES_RATE_CARD.iaas[vmSize];
  const { targetUtilization, minInstances, scaleUpDelayHours, daysPerMonth } = SYSTEM_PARAMETERS;

  const requiredPerHour = hourlyTraffic.map((rps) =>
    calculateRequiredInstances(rps, vm.capacityRps)
  );
  const peakTrafficRps = Math.max(...hourlyTraffic, 0);
  const peakRequiredInstances = Math.max(...requiredPerHour, minInstances);

  const hourlyData: ElasticityHourPoint[] = [];
  const slaBreachHours: number[] = [];

  // Hour 0 starts provisioned for hour 0 baseline (at least minInstances).
  // For hours 1..23, any scale-up triggered in hour h-1 arrives at hour h.
  let prevAvailable = Math.max(minInstances, requiredPerHour[0] ?? minInstances);
  let pendingTarget = prevAvailable;

  for (let hour = 0; hour < hourlyTraffic.length; hour++) {
    const trafficRps = hourlyTraffic[hour] ?? 0;
    const requiredInstances = requiredPerHour[hour] ?? minInstances;

    let availableInstances: number;
    let scaleAction: ElasticityHourPoint['scaleAction'] = 'steady';

    if (hour === 0) {
      availableInstances = prevAvailable;
      scaleAction = 'steady';
      pendingTarget = requiredInstances;
    } else {
      // Instances requested in the previous hour become ready now (after 1-hour scale-up delay)
      const capacityArriving = Math.max(prevAvailable, pendingTarget);

      if (requiredInstances > capacityArriving) {
        // Need to scale UP: newly requested instances cannot serve traffic in this hour
        availableInstances = capacityArriving;
        pendingTarget = requiredInstances;
        scaleAction = 'scale-up-pending';
      } else if (requiredInstances < capacityArriving) {
        // Scale DOWN takes effect for this hour (never below minInstances)
        availableInstances = Math.max(minInstances, requiredInstances);
        pendingTarget = availableInstances;
        scaleAction = availableInstances < prevAvailable ? 'scaled-down' : 'scaled-up';
      } else {
        availableInstances = capacityArriving;
        pendingTarget = availableInstances;
        scaleAction = availableInstances > prevAvailable ? 'scaled-up' : 'steady';
      }
    }

    const effectiveCapacityRps = round2(availableInstances * vm.capacityRps * targetUtilization);
    const maxRawCapacity = availableInstances * vm.capacityRps;
    const utilizationPct =
      maxRawCapacity > 0 ? round2((trafficRps / maxRawCapacity) * 100) : 0;

    // SLA breach occurs when available instances cannot satisfy traffic at target utilization
    const isSlaBreach = availableInstances < requiredInstances;
    if (isSlaBreach) {
      slaBreachHours.push(hour);
    }

    hourlyData.push({
      hour,
      label: `${String(hour).padStart(2, '0')}:00`,
      trafficRps,
      requiredInstances,
      availableInstances,
      fixedPeakInstances: peakRequiredInstances,
      effectiveCapacityRps,
      utilizationPct,
      isSlaBreach,
      scaleAction,
      hourlyElasticCostInr: round2(availableInstances * vm.hourlyRateInr),
      hourlyFixedCostInr: round2(peakRequiredInstances * vm.hourlyRateInr),
    });

    prevAvailable = availableInstances;
  }

  const totalRequiredInstanceHoursPerDay = requiredPerHour.reduce((sum, n) => sum + n, 0);
  const totalAvailableInstanceHoursPerDay = hourlyData.reduce(
    (sum, pt) => sum + pt.availableInstances,
    0
  );
  const fixedPeakInstanceHoursPerDay = peakRequiredInstances * hourlyTraffic.length;

  const overProvisioningWastePct =
    fixedPeakInstanceHoursPerDay > 0
      ? round2(
          ((fixedPeakInstanceHoursPerDay - totalRequiredInstanceHoursPerDay) /
            fixedPeakInstanceHoursPerDay) *
            100
        )
      : 0;

  const fixedMonthlyComputeInr = round2(
    fixedPeakInstanceHoursPerDay * daysPerMonth * vm.hourlyRateInr
  );
  const elasticMonthlyComputeInr = round2(
    totalAvailableInstanceHoursPerDay * daysPerMonth * vm.hourlyRateInr
  );
  const monthlyMoneySavedInr = round2(Math.max(0, fixedMonthlyComputeInr - elasticMonthlyComputeInr));

  return {
    vmSize,
    vmLabel: vm.label,
    instanceCapacityRps: vm.capacityRps,
    hourlyRateInr: vm.hourlyRateInr,
    targetUtilization,
    minInstances,
    scaleUpDelayHours,
    peakTrafficRps,
    peakRequiredInstances,
    totalRequiredInstanceHoursPerDay,
    totalAvailableInstanceHoursPerDay,
    fixedPeakInstanceHoursPerDay,
    overProvisioningWastePct,
    fixedMonthlyComputeInr,
    elasticMonthlyComputeInr,
    monthlyMoneySavedInr,
    slaBreachHoursCount: slaBreachHours.length,
    slaBreachHours,
    hourlyData,
  };
}
