import {
  ABES_RATE_CARD,
  SYSTEM_PARAMETERS,
  VmSizeKey,
} from '@/config/cloudwise.config';
import {
  BreakEvenPoint,
  BreakEvenResult,
  CostComparisonResult,
  CostOptionBreakdown,
  MixedPlanResult,
  WorkloadInput,
} from '@/types/cloudwise';

/**
 * Exact Page 1 formula:
 * Instances needed in an hour = MAX(MIN_INSTANCES, CEILING(rps / (capacity * TARGET_UTILIZATION)))
 */
export function calculateRequiredInstances(rps: number, instanceCapacityRps: number): number {
  if (rps <= 0) {
    return SYSTEM_PARAMETERS.minInstances;
  }
  const effectiveCapacity = instanceCapacityRps * SYSTEM_PARAMETERS.targetUtilization;
  return Math.max(SYSTEM_PARAMETERS.minInstances, Math.ceil(rps / effectiveCapacity));
}

function roundInr(value: number): number {
  return Math.round(value * 100) / 100;
}

export function calculateStorageCost(storageGb: number): number {
  return roundInr(Math.max(0, storageGb) * ABES_RATE_CARD.storagePerGbMonthInr);
}

export function calculateTransferCost(dataTransferOutGb: number): number {
  return roundInr(Math.max(0, dataTransferOutGb) * ABES_RATE_CARD.dataTransferOutPerGbInr);
}

export function calculateOnDemandIaas(
  input: WorkloadInput,
  vmSize: VmSizeKey
): CostOptionBreakdown {
  const vm = ABES_RATE_CARD.iaas[vmSize];
  const hourlyInstances = input.hourlyTraffic.map((rps) =>
    calculateRequiredInstances(rps, vm.capacityRps)
  );
  const dailyInstanceHours = hourlyInstances.reduce((sum, count) => sum + count, 0);
  const monthlyInstanceHours = dailyInstanceHours * SYSTEM_PARAMETERS.daysPerMonth;
  const computeCostInr = roundInr(monthlyInstanceHours * vm.hourlyRateInr);
  const storageCostInr = calculateStorageCost(input.storageGb);
  const transferCostInr = calculateTransferCost(input.dataTransferOutGb);
  const totalMonthlyCostInr = roundInr(computeCostInr + storageCostInr + transferCostInr);

  const minCount = Math.min(...hourlyInstances);
  const maxCount = Math.max(...hourlyInstances);

  return {
    id: `on-demand-iaas-${vmSize}`,
    name: `On-Demand ${vm.label}`,
    category: 'on-demand-iaas',
    vmSize,
    computeCostInr,
    storageCostInr,
    transferCostInr,
    totalMonthlyCostInr,
    percentMoreThanCheapest: 0,
    isCheapest: false,
    details: `${monthlyInstanceHours.toLocaleString('en-IN')} instance-hrs/mo × ₹${vm.hourlyRateInr}/hr`,
    unitsSummary: `${minCount}–${maxCount} VMs (${vm.capacityRps} req/s each)`,
  };
}

export function calculateReservedIaas(
  input: WorkloadInput,
  vmSize: VmSizeKey
): CostOptionBreakdown {
  const vm = ABES_RATE_CARD.iaas[vmSize];
  const peakRps = Math.max(...input.hourlyTraffic, 0);
  const peakInstances = calculateRequiredInstances(peakRps, vm.capacityRps);
  const discountedHourlyRate = vm.hourlyRateInr * (1 - ABES_RATE_CARD.reservedDiscountRate);
  const computeCostInr = roundInr(
    peakInstances * SYSTEM_PARAMETERS.hoursPerMonth * discountedHourlyRate
  );
  const storageCostInr = calculateStorageCost(input.storageGb);
  const transferCostInr = calculateTransferCost(input.dataTransferOutGb);
  const totalMonthlyCostInr = roundInr(computeCostInr + storageCostInr + transferCostInr);

  return {
    id: `reserved-iaas-${vmSize}`,
    name: `Reserved ${vm.label}`,
    category: 'reserved-iaas',
    vmSize,
    computeCostInr,
    storageCostInr,
    transferCostInr,
    totalMonthlyCostInr,
    percentMoreThanCheapest: 0,
    isCheapest: false,
    details: `${peakInstances} VM(s) × 720 hrs × ₹${discountedHourlyRate.toFixed(2)}/hr (40% off)`,
    unitsSummary: `${peakInstances} reserved VM(s) 24×7`,
  };
}

export function calculatePaaS(input: WorkloadInput): CostOptionBreakdown {
  const paas = ABES_RATE_CARD.paas;
  const hourlyInstances = input.hourlyTraffic.map((rps) =>
    calculateRequiredInstances(rps, paas.capacityRps)
  );
  const dailyInstanceHours = hourlyInstances.reduce((sum, count) => sum + count, 0);
  const monthlyInstanceHours = dailyInstanceHours * SYSTEM_PARAMETERS.daysPerMonth;
  const computeCostInr = roundInr(monthlyInstanceHours * paas.hourlyRateInr);
  const storageCostInr = calculateStorageCost(input.storageGb);
  const transferCostInr = calculateTransferCost(input.dataTransferOutGb);
  const totalMonthlyCostInr = roundInr(computeCostInr + storageCostInr + transferCostInr);

  const minCount = Math.min(...hourlyInstances);
  const maxCount = Math.max(...hourlyInstances);

  return {
    id: 'paas',
    name: paas.label,
    category: 'paas',
    computeCostInr,
    storageCostInr,
    transferCostInr,
    totalMonthlyCostInr,
    percentMoreThanCheapest: 0,
    isCheapest: false,
    details: `${monthlyInstanceHours.toLocaleString('en-IN')} instance-hrs/mo × ₹${paas.hourlyRateInr}/hr`,
    unitsSummary: `${minCount}–${maxCount} app instances (${paas.capacityRps} req/s each)`,
  };
}

export function calculateSaaS(input: WorkloadInput): CostOptionBreakdown {
  const computeCostInr = roundInr(input.users * ABES_RATE_CARD.saas.monthlyRatePerUserInr);
  // Storage and transfer are bundled into the SaaS per-user subscription
  const storageCostInr = 0;
  const transferCostInr = 0;
  const totalMonthlyCostInr = computeCostInr;

  return {
    id: 'saas',
    name: ABES_RATE_CARD.saas.label,
    category: 'saas',
    computeCostInr,
    storageCostInr,
    transferCostInr,
    totalMonthlyCostInr,
    percentMoreThanCheapest: 0,
    isCheapest: false,
    details: `${input.users.toLocaleString('en-IN')} users × ₹${ABES_RATE_CARD.saas.monthlyRatePerUserInr}/user/mo (storage & egress bundled)`,
    unitsSummary: `Unlimited req/s (${input.users.toLocaleString('en-IN')} seats)`,
  };
}

export function calculateOnPremise(input: WorkloadInput): CostOptionBreakdown {
  const onPrem = ABES_RATE_CARD.onPremise;
  const peakRps = Math.max(...input.hourlyTraffic, 0);
  const serversNeeded = calculateRequiredInstances(peakRps, onPrem.capacityRps);
  const monthlyDepreciationPerServer = onPrem.upfrontCostInr / onPrem.amortizationMonths;
  const monthlyHardwareDepreciation = serversNeeded * monthlyDepreciationPerServer;
  const monthlyUpkeep = serversNeeded * onPrem.monthlyUpkeepInr;
  const computeCostInr = roundInr(monthlyHardwareDepreciation + monthlyUpkeep);
  // Local server disk is included in hardware CapEx; cloud egress does not apply to on-prem hardware
  const storageCostInr = 0;
  const transferCostInr = 0;
  const totalMonthlyCostInr = computeCostInr;

  return {
    id: 'on-premise',
    name: onPrem.label,
    category: 'on-premise',
    computeCostInr,
    storageCostInr,
    transferCostInr,
    totalMonthlyCostInr,
    percentMoreThanCheapest: 0,
    isCheapest: false,
    details: `${serversNeeded} server(s) × (₹${roundInr(monthlyDepreciationPerServer).toLocaleString('en-IN')} depreciation + ₹${onPrem.monthlyUpkeepInr.toLocaleString('en-IN')} upkeep)`,
    unitsSummary: `${serversNeeded} physical server(s) (${onPrem.capacityRps} req/s each)`,
  };
}

/**
 * Bonus Feature B: Mixed IaaS Plan Optimizer
 * Finds the cheapest combination of Reserved base-load instances + On-Demand peak spillover instances.
 */
export function calculateOptimalMixedPlan(
  input: WorkloadInput,
  preferredVmSize: VmSizeKey
): MixedPlanResult {
  const storageCostInr = calculateStorageCost(input.storageGb);
  const transferCostInr = calculateTransferCost(input.dataTransferOutGb);
  const sizes: VmSizeKey[] = ['small', 'medium', 'large'];

  const evaluateSize = (size: VmSizeKey) => {
    const vm = ABES_RATE_CARD.iaas[size];
    const hourlyRequired = input.hourlyTraffic.map((rps) =>
      calculateRequiredInstances(rps, vm.capacityRps)
    );
    const peakInstances = Math.max(...hourlyRequired);
    const discountedRate = vm.hourlyRateInr * (1 - ABES_RATE_CARD.reservedDiscountRate);

    let bestReserved = 0;
    let bestReservedCompute = 0;
    let bestOnDemandCompute = Infinity;
    let bestTotalCompute = Infinity;

    for (let r = 0; r <= peakInstances; r++) {
      const reservedCompute = r * SYSTEM_PARAMETERS.hoursPerMonth * discountedRate;
      const dailySpilloverHours = hourlyRequired.reduce(
        (sum, req) => sum + Math.max(0, req - r),
        0
      );
      const onDemandCompute = dailySpilloverHours * SYSTEM_PARAMETERS.daysPerMonth * vm.hourlyRateInr;
      const totalCompute = reservedCompute + onDemandCompute;

      if (totalCompute < bestTotalCompute) {
        bestTotalCompute = totalCompute;
        bestReserved = r;
        bestReservedCompute = reservedCompute;
        bestOnDemandCompute = onDemandCompute;
      }
    }

    return {
      vmSize: size,
      vmLabel: vm.label,
      reservedInstances: bestReserved,
      peakTotalInstances: peakInstances,
      reservedMonthlyComputeInr: roundInr(bestReservedCompute),
      onDemandSpilloverComputeInr: roundInr(bestOnDemandCompute),
      storageCostInr,
      transferCostInr,
      totalMonthlyCostInr: roundInr(bestTotalCompute + storageCostInr + transferCostInr),
    };
  };

  const evaluations = sizes.map(evaluateSize);
  const cheapestAcrossAll = evaluations.reduce((best, curr) =>
    curr.totalMonthlyCostInr < best.totalMonthlyCostInr ? curr : best
  );

  // Compare savings against the selected VM's on-demand and reserved costs
  const matchingOnDemand = calculateOnDemandIaas(input, cheapestAcrossAll.vmSize);
  const matchingReserved = calculateReservedIaas(input, cheapestAcrossAll.vmSize);
  const savingsVsOnDemandInr = roundInr(
    Math.max(0, matchingOnDemand.totalMonthlyCostInr - cheapestAcrossAll.totalMonthlyCostInr)
  );
  const savingsVsReservedInr = roundInr(
    Math.max(0, matchingReserved.totalMonthlyCostInr - cheapestAcrossAll.totalMonthlyCostInr)
  );
  const savingsPercentVsOnDemand =
    matchingOnDemand.totalMonthlyCostInr > 0
      ? roundInr((savingsVsOnDemandInr / matchingOnDemand.totalMonthlyCostInr) * 100)
      : 0;

  // Keep preferredVmSize referenced cleanly if needed
  void preferredVmSize;

  return {
    ...cheapestAcrossAll,
    savingsVsOnDemandInr,
    savingsVsReservedInr,
    savingsPercentVsOnDemand,
    allSizesEvaluated: evaluations.map((e) => ({
      vmSize: e.vmSize,
      reservedInstances: e.reservedInstances,
      totalMonthlyCostInr: e.totalMonthlyCostInr,
    })),
  };
}

/**
 * Bonus Feature A: Break-Even Analysis
 * Compares cumulative On-Premise cash outflow (Upfront CapEx + Monthly Upkeep)
 * against cumulative Cloud monthly spending over 48 months.
 */
export function calculateBreakEven(
  input: WorkloadInput,
  cheapestCloudOption: CostOptionBreakdown,
  onDemandIaasOption: CostOptionBreakdown,
  paasOption: CostOptionBreakdown
): BreakEvenResult {
  const onPrem = ABES_RATE_CARD.onPremise;
  const peakRps = Math.max(...input.hourlyTraffic, 0);
  const serversNeeded = calculateRequiredInstances(peakRps, onPrem.capacityRps);
  const upfrontInr = serversNeeded * onPrem.upfrontCostInr;
  const monthlyUpkeepInr = serversNeeded * onPrem.monthlyUpkeepInr;

  const monthlyCloudSavingsOverUpkeep =
    cheapestCloudOption.totalMonthlyCostInr - monthlyUpkeepInr;

  let breakEvenMonth: number | null = null;
  if (monthlyCloudSavingsOverUpkeep > 0) {
    breakEvenMonth = Math.ceil(upfrontInr / monthlyCloudSavingsOverUpkeep);
  }

  const maxMonths = Math.max(36, Math.min(60, breakEvenMonth ? breakEvenMonth + 6 : 36));
  const timeline: BreakEvenPoint[] = [];

  for (let month = 1; month <= maxMonths; month++) {
    timeline.push({
      month,
      onPremiseCumulativeInr: roundInr(upfrontInr + month * monthlyUpkeepInr),
      cheapestCloudCumulativeInr: roundInr(month * cheapestCloudOption.totalMonthlyCostInr),
      onDemandIaasCumulativeInr: roundInr(month * onDemandIaasOption.totalMonthlyCostInr),
      paasCumulativeInr: roundInr(month * paasOption.totalMonthlyCostInr),
    });
  }

  let summary = '';
  if (breakEvenMonth === null) {
    summary = `${cheapestCloudOption.name} (₹${cheapestCloudOption.totalMonthlyCostInr.toLocaleString('en-IN')}/mo) is cheaper than On-Premise monthly upkeep alone (₹${monthlyUpkeepInr.toLocaleString('en-IN')}/mo), so On-Premise never breaks even.`;
  } else if (breakEvenMonth <= 36) {
    summary = `On-Premise (${serversNeeded} server${serversNeeded > 1 ? 's' : ''}) breaks even in Month ${breakEvenMonth} compared to ${cheapestCloudOption.name}, within the 36-month hardware lifecycle.`;
  } else {
    summary = `On-Premise would only break even in Month ${breakEvenMonth} (beyond the 36-month server lifecycle), making ${cheapestCloudOption.name} more economical.`;
  }

  return {
    onPremiseServersNeeded: serversNeeded,
    onPremiseUpfrontInr: upfrontInr,
    onPremiseMonthlyUpkeepInr: monthlyUpkeepInr,
    cheapestCloudName: cheapestCloudOption.name,
    cheapestCloudMonthlyInr: cheapestCloudOption.totalMonthlyCostInr,
    breakEvenMonth,
    summary,
    timeline,
  };
}

export function compareMonthlyCosts(input: WorkloadInput): CostComparisonResult {
  const vmSize = input.preferredVmSize;
  const peakRps = Math.max(...input.hourlyTraffic, 0);
  const avgRps = roundInr(
    input.hourlyTraffic.reduce((sum, v) => sum + v, 0) / Math.max(input.hourlyTraffic.length, 1)
  );

  const onDemandAll = {
    small: calculateOnDemandIaas(input, 'small'),
    medium: calculateOnDemandIaas(input, 'medium'),
    large: calculateOnDemandIaas(input, 'large'),
  };

  const reservedAll = {
    small: calculateReservedIaas(input, 'small'),
    medium: calculateReservedIaas(input, 'medium'),
    large: calculateReservedIaas(input, 'large'),
  };

  const paas = calculatePaaS(input);
  const saas = calculateSaaS(input);
  const onPremise = calculateOnPremise(input);

  const rawOptions: CostOptionBreakdown[] = [
    onDemandAll[vmSize],
    reservedAll[vmSize],
    paas,
    saas,
    onPremise,
  ];

  const minCost = Math.min(...rawOptions.map((o) => o.totalMonthlyCostInr));

  const options = rawOptions.map((opt) => {
    const isCheapest = opt.totalMonthlyCostInr === minCost;
    const percentMoreThanCheapest =
      minCost > 0 ? roundInr(((opt.totalMonthlyCostInr - minCost) / minCost) * 100) : 0;
    return {
      ...opt,
      isCheapest,
      percentMoreThanCheapest,
    };
  });

  const cheapestOption = options.find((o) => o.isCheapest) ?? options[0];

  const cloudOnlyOptions = options.filter((o) => o.category !== 'on-premise');
  const cheapestCloudOption = cloudOnlyOptions.reduce((best, curr) =>
    curr.totalMonthlyCostInr < best.totalMonthlyCostInr ? curr : best
  );

  const mixedPlan = calculateOptimalMixedPlan(input, vmSize);
  const breakEven = calculateBreakEven(
    input,
    cheapestCloudOption,
    onDemandAll[vmSize],
    paas
  );

  return {
    selectedVmSize: vmSize,
    peakRps,
    avgRps,
    options,
    iaasAllSizes: {
      onDemand: onDemandAll,
      reserved: reservedAll,
    },
    cheapestOption,
    mixedPlan,
    breakEven,
  };
}
