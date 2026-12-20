import { VmSizeKey, WorkloadType } from '@/config/cloudwise.config';

export type ServiceModel = 'IaaS' | 'PaaS' | 'SaaS';
export type DeploymentModel =
  | 'Public Cloud'
  | 'Private Cloud'
  | 'Hybrid Cloud'
  | 'Community Cloud';

export interface WorkloadInput {
  name: string;
  description?: string;
  users: number;
  avgRps: number;
  storageGb: number;
  dataTransferOutGb: number;
  needsOsControl: boolean;
  dataOnCampus: boolean;
  workloadType: WorkloadType;
  preferredVmSize: VmSizeKey;
  hourlyTraffic: number[]; // Always length 24
}

export interface TriggeredRule {
  id: string;
  category: 'service' | 'deployment';
  title: string;
  condition: string;
  effect: string;
  priority: number;
}

export interface AlternativeRecommendation {
  model: string;
  category: 'service' | 'deployment';
  whenToChoose: string;
}

export interface RecommendationResult {
  serviceModel: ServiceModel;
  deploymentModel: DeploymentModel;
  serviceReason: string;
  deploymentReason: string;
  conflictNotes: string[];
  servicePros: string[];
  serviceCons: string[];
  deploymentPros: string[];
  deploymentCons: string[];
  triggeredRules: TriggeredRule[];
  alternatives: AlternativeRecommendation[];
}

export interface CostOptionBreakdown {
  id: string;
  name: string;
  category: 'on-demand-iaas' | 'reserved-iaas' | 'paas' | 'saas' | 'on-premise' | 'mixed-iaas';
  vmSize?: VmSizeKey;
  computeCostInr: number;
  storageCostInr: number;
  transferCostInr: number;
  totalMonthlyCostInr: number;
  percentMoreThanCheapest: number;
  isCheapest: boolean;
  details: string;
  unitsSummary: string;
}

export interface MixedPlanResult {
  vmSize: VmSizeKey;
  vmLabel: string;
  reservedInstances: number;
  peakTotalInstances: number;
  reservedMonthlyComputeInr: number;
  onDemandSpilloverComputeInr: number;
  storageCostInr: number;
  transferCostInr: number;
  totalMonthlyCostInr: number;
  savingsVsOnDemandInr: number;
  savingsVsReservedInr: number;
  savingsPercentVsOnDemand: number;
  allSizesEvaluated: Array<{
    vmSize: VmSizeKey;
    reservedInstances: number;
    totalMonthlyCostInr: number;
  }>;
}

export interface BreakEvenPoint {
  month: number;
  onPremiseCumulativeInr: number;
  cheapestCloudCumulativeInr: number;
  onDemandIaasCumulativeInr: number;
  paasCumulativeInr: number;
}

export interface BreakEvenResult {
  onPremiseServersNeeded: number;
  onPremiseUpfrontInr: number;
  onPremiseMonthlyUpkeepInr: number;
  cheapestCloudName: string;
  cheapestCloudMonthlyInr: number;
  breakEvenMonth: number | null; // null if cloud stays cheaper forever
  summary: string;
  timeline: BreakEvenPoint[];
}

export interface CostComparisonResult {
  selectedVmSize: VmSizeKey;
  peakRps: number;
  avgRps: number;
  options: CostOptionBreakdown[];
  iaasAllSizes: {
    onDemand: Record<VmSizeKey, CostOptionBreakdown>;
    reserved: Record<VmSizeKey, CostOptionBreakdown>;
  };
  cheapestOption: CostOptionBreakdown;
  mixedPlan: MixedPlanResult;
  breakEven: BreakEvenResult;
}

export interface ElasticityHourPoint {
  hour: number;
  label: string; // "00:00" .. "23:00"
  trafficRps: number;
  requiredInstances: number;
  availableInstances: number;
  fixedPeakInstances: number;
  effectiveCapacityRps: number;
  utilizationPct: number;
  isSlaBreach: boolean;
  scaleAction: 'steady' | 'scale-up-pending' | 'scaled-up' | 'scaled-down';
  hourlyElasticCostInr: number;
  hourlyFixedCostInr: number;
}

export interface ElasticitySimulationResult {
  vmSize: VmSizeKey;
  vmLabel: string;
  instanceCapacityRps: number;
  hourlyRateInr: number;
  targetUtilization: number;
  minInstances: number;
  scaleUpDelayHours: number;
  peakTrafficRps: number;
  peakRequiredInstances: number;
  totalRequiredInstanceHoursPerDay: number;
  totalAvailableInstanceHoursPerDay: number;
  fixedPeakInstanceHoursPerDay: number;
  overProvisioningWastePct: number;
  fixedMonthlyComputeInr: number;
  elasticMonthlyComputeInr: number;
  monthlyMoneySavedInr: number;
  slaBreachHoursCount: number;
  slaBreachHours: number[];
  hourlyData: ElasticityHourPoint[];
}

export interface EstimateResponse {
  workload: WorkloadInput;
  recommendation: RecommendationResult;
  costComparison: CostComparisonResult;
  elasticity: ElasticitySimulationResult;
  generatedAt: string;
}

export interface SavedScenarioSummary {
  id: string;
  name: string;
  description: string;
  users: number;
  avgRps: number;
  peakRps: number;
  preferredVmSize: VmSizeKey;
  recommendedServiceModel: ServiceModel;
  recommendedDeploymentModel: DeploymentModel;
  cheapestOption: string;
  cheapestMonthlyCostInr: number;
  slaBreachHours: number;
  overProvisioningWastePct: number;
  createdAt: string;
  updatedAt: string;
}

export interface SavedScenarioDetail extends SavedScenarioSummary {
  workload: WorkloadInput;
  estimate: EstimateResponse;
}
