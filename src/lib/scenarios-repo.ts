import { randomUUID } from 'crypto';
import { ensureSchema, getPool, withTransaction } from './db';
import { runFullEstimate } from './estimator';
import {
  CostComparisonResult,
  DeploymentModel,
  ElasticitySimulationResult,
  RecommendationResult,
  SavedScenarioDetail,
  SavedScenarioSummary,
  ServiceModel,
  WorkloadInput,
} from '@/types/cloudwise';
import { VmSizeKey, WorkloadType } from '@/config/cloudwise.config';

interface JoinedScenarioRow {
  id: string;
  name: string;
  description: string;
  created_at: Date;
  updated_at: Date;
  users: number;
  avg_rps: string;
  peak_rps: string;
  storage_gb: string;
  data_transfer_out_gb: string;
  needs_os_control: boolean;
  data_on_campus: boolean;
  workload_type: WorkloadType;
  preferred_vm_size: VmSizeKey;
  hourly_traffic: number[];
  recommended_service_model: ServiceModel;
  recommended_deployment_model: DeploymentModel;
  cheapest_option: string;
  cheapest_monthly_cost: string;
  recommendation_json: RecommendationResult;
  cost_comparison_json: CostComparisonResult;
  sla_breach_hours: number;
  over_provisioning_waste_pct: string;
  simulation_json: ElasticitySimulationResult;
}

function mapSummary(row: JoinedScenarioRow): SavedScenarioSummary {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    users: Number(row.users),
    avgRps: Number(row.avg_rps),
    peakRps: Number(row.peak_rps),
    preferredVmSize: row.preferred_vm_size,
    recommendedServiceModel: row.recommended_service_model,
    recommendedDeploymentModel: row.recommended_deployment_model,
    cheapestOption: row.cheapest_option,
    cheapestMonthlyCostInr: Number(row.cheapest_monthly_cost),
    slaBreachHours: Number(row.sla_breach_hours),
    overProvisioningWastePct: Number(row.over_provisioning_waste_pct),
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
  };
}

function mapDetail(row: JoinedScenarioRow): SavedScenarioDetail {
  const workload: WorkloadInput = {
    name: row.name,
    description: row.description,
    users: Number(row.users),
    avgRps: Number(row.avg_rps),
    storageGb: Number(row.storage_gb),
    dataTransferOutGb: Number(row.data_transfer_out_gb),
    needsOsControl: Boolean(row.needs_os_control),
    dataOnCampus: Boolean(row.data_on_campus),
    workloadType: row.workload_type,
    preferredVmSize: row.preferred_vm_size,
    hourlyTraffic: Array.isArray(row.hourly_traffic) ? row.hourly_traffic.map(Number) : [],
  };

  return {
    ...mapSummary(row),
    workload,
    estimate: {
      workload,
      recommendation: row.recommendation_json,
      costComparison: row.cost_comparison_json,
      elasticity: row.simulation_json,
      generatedAt: new Date(row.updated_at).toISOString(),
    },
  };
}

const BASE_SELECT = `
  SELECT
    s.id, s.name, s.description, s.created_at, s.updated_at,
    w.users, w.avg_rps, w.peak_rps, w.storage_gb, w.data_transfer_out_gb,
    w.needs_os_control, w.data_on_campus, w.workload_type, w.preferred_vm_size, w.hourly_traffic,
    c.recommended_service_model, c.recommended_deployment_model,
    c.cheapest_option, c.cheapest_monthly_cost, c.recommendation_json, c.cost_comparison_json,
    sim.sla_breach_hours, sim.over_provisioning_waste_pct, sim.simulation_json
  FROM scenarios s
  INNER JOIN workload_inputs w ON w.scenario_id = s.id
  INNER JOIN cost_estimates c ON c.scenario_id = s.id
  INNER JOIN simulation_results sim ON sim.scenario_id = s.id
`;

export async function listScenarios(): Promise<SavedScenarioSummary[]> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<JoinedScenarioRow>(
    `${BASE_SELECT} ORDER BY s.updated_at DESC`
  );
  return rows.map(mapSummary);
}

export async function getScenarioById(id: string): Promise<SavedScenarioDetail | null> {
  await ensureSchema();
  const pool = getPool();
  const { rows } = await pool.query<JoinedScenarioRow>(
    `${BASE_SELECT} WHERE s.id = $1 LIMIT 1`,
    [id]
  );
  if (rows.length === 0) {
    return null;
  }
  return mapDetail(rows[0]);
}

export async function createScenario(input: WorkloadInput): Promise<SavedScenarioDetail> {
  const estimate = runFullEstimate(input);
  const scenarioId = randomUUID();
  const workloadId = randomUUID();
  const estimateId = randomUUID();
  const simulationId = randomUUID();

  await withTransaction(async (client) => {
    await client.query(
      `INSERT INTO scenarios (id, name, description) VALUES ($1, $2, $3)`,
      [scenarioId, input.name, input.description ?? '']
    );

    await client.query(
      `INSERT INTO workload_inputs (
        id, scenario_id, users, avg_rps, peak_rps, storage_gb, data_transfer_out_gb,
        needs_os_control, data_on_campus, workload_type, preferred_vm_size, hourly_traffic
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [
        workloadId,
        scenarioId,
        input.users,
        estimate.costComparison.avgRps,
        estimate.costComparison.peakRps,
        input.storageGb,
        input.dataTransferOutGb,
        input.needsOsControl,
        input.dataOnCampus,
        input.workloadType,
        input.preferredVmSize,
        JSON.stringify(input.hourlyTraffic),
      ]
    );

    await client.query(
      `INSERT INTO cost_estimates (
        id, scenario_id, recommended_service_model, recommended_deployment_model,
        cheapest_option, cheapest_monthly_cost, recommendation_json, cost_comparison_json
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        estimateId,
        scenarioId,
        estimate.recommendation.serviceModel,
        estimate.recommendation.deploymentModel,
        estimate.costComparison.cheapestOption.name,
        estimate.costComparison.cheapestOption.totalMonthlyCostInr,
        JSON.stringify(estimate.recommendation),
        JSON.stringify(estimate.costComparison),
      ]
    );

    await client.query(
      `INSERT INTO simulation_results (
        id, scenario_id, vm_size, peak_required_instances, sla_breach_hours,
        over_provisioning_waste_pct, monthly_money_saved, simulation_json
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        simulationId,
        scenarioId,
        estimate.elasticity.vmSize,
        estimate.elasticity.peakRequiredInstances,
        estimate.elasticity.slaBreachHoursCount,
        estimate.elasticity.overProvisioningWastePct,
        estimate.elasticity.monthlyMoneySavedInr,
        JSON.stringify(estimate.elasticity),
      ]
    );
  });

  const saved = await getScenarioById(scenarioId);
  if (!saved) {
    throw new Error('Failed to load newly created scenario from database.');
  }
  return saved;
}

export async function updateScenario(
  id: string,
  patch: { name?: string; description?: string; workload?: WorkloadInput }
): Promise<SavedScenarioDetail | null> {
  const existing = await getScenarioById(id);
  if (!existing) {
    return null;
  }

  const nextWorkload: WorkloadInput = patch.workload
    ? {
        ...patch.workload,
        name: patch.name ?? patch.workload.name,
        description: patch.description ?? patch.workload.description ?? existing.description,
      }
    : {
        ...existing.workload,
        name: patch.name ?? existing.name,
        description: patch.description ?? existing.description,
      };

  const estimate = runFullEstimate(nextWorkload);

  await withTransaction(async (client) => {
    await client.query(
      `UPDATE scenarios SET name = $1, description = $2, updated_at = NOW() WHERE id = $3`,
      [nextWorkload.name, nextWorkload.description ?? '', id]
    );

    await client.query(
      `UPDATE workload_inputs SET
        users = $1, avg_rps = $2, peak_rps = $3, storage_gb = $4, data_transfer_out_gb = $5,
        needs_os_control = $6, data_on_campus = $7, workload_type = $8, preferred_vm_size = $9,
        hourly_traffic = $10, updated_at = NOW()
      WHERE scenario_id = $11`,
      [
        nextWorkload.users,
        estimate.costComparison.avgRps,
        estimate.costComparison.peakRps,
        nextWorkload.storageGb,
        nextWorkload.dataTransferOutGb,
        nextWorkload.needsOsControl,
        nextWorkload.dataOnCampus,
        nextWorkload.workloadType,
        nextWorkload.preferredVmSize,
        JSON.stringify(nextWorkload.hourlyTraffic),
        id,
      ]
    );

    await client.query(
      `UPDATE cost_estimates SET
        recommended_service_model = $1, recommended_deployment_model = $2,
        cheapest_option = $3, cheapest_monthly_cost = $4,
        recommendation_json = $5, cost_comparison_json = $6, updated_at = NOW()
      WHERE scenario_id = $7`,
      [
        estimate.recommendation.serviceModel,
        estimate.recommendation.deploymentModel,
        estimate.costComparison.cheapestOption.name,
        estimate.costComparison.cheapestOption.totalMonthlyCostInr,
        JSON.stringify(estimate.recommendation),
        JSON.stringify(estimate.costComparison),
        id,
      ]
    );

    await client.query(
      `UPDATE simulation_results SET
        vm_size = $1, peak_required_instances = $2, sla_breach_hours = $3,
        over_provisioning_waste_pct = $4, monthly_money_saved = $5,
        simulation_json = $6, updated_at = NOW()
      WHERE scenario_id = $7`,
      [
        estimate.elasticity.vmSize,
        estimate.elasticity.peakRequiredInstances,
        estimate.elasticity.slaBreachHoursCount,
        estimate.elasticity.overProvisioningWastePct,
        estimate.elasticity.monthlyMoneySavedInr,
        JSON.stringify(estimate.elasticity),
        id,
      ]
    );
  });

  return getScenarioById(id);
}

export async function deleteScenario(id: string): Promise<boolean> {
  await ensureSchema();
  const pool = getPool();
  const result = await pool.query(`DELETE FROM scenarios WHERE id = $1`, [id]);
  return (result.rowCount ?? 0) > 0;
}
