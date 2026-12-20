import { EstimateResponse, WorkloadInput } from '@/types/cloudwise';
import { recommendCloudModels } from './recommendation';
import { compareMonthlyCosts } from './cost-calculator';
import { simulateElasticity } from './elasticity-simulator';

export function runFullEstimate(input: WorkloadInput): EstimateResponse {
  const recommendation = recommendCloudModels(input);
  const costComparison = compareMonthlyCosts(input);
  const elasticity = simulateElasticity(input.hourlyTraffic, input.preferredVmSize);

  return {
    workload: input,
    recommendation,
    costComparison,
    elasticity,
    generatedAt: new Date().toISOString(),
  };
}
