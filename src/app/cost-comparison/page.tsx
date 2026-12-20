'use client';

import React from 'react';
import { Award, Download, Layers, TrendingUp } from 'lucide-react';
import { ABES_RATE_CARD, VmSizeKey } from '@/config/cloudwise.config';
import { useWorkload } from '@/context/WorkloadContext';
import { BreakEvenChart, CostComparisonChart } from '@/components/Charts';
import { formatInr } from '@/lib/format';
import { exportScenarioPdf } from '@/lib/pdf-export';

export default function CostComparisonPage() {
  const { workload, setWorkload, estimate } = useWorkload();
  const { costComparison } = estimate;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Monthly Cost Comparison
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            ABES Cloud Rate Card (30 days = 720 hours) for <strong>{workload.name}</strong>.
            Compute, Storage (₹2/GB), and Data Transfer (₹5/GB) itemized separately.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-navy-900 p-1">
            {(['small', 'medium', 'large'] as VmSizeKey[]).map((size) => (
              <button
                key={size}
                type="button"
                onClick={() => setWorkload((p) => ({ ...p, preferredVmSize: size }))}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition ${
                  workload.preferredVmSize === size
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                }`}
              >
                IaaS {size}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => exportScenarioPdf(estimate)}
            className="cw-btn-secondary text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* Cheapest Highlight Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 p-5 text-white shadow-md flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15">
            <Award className="h-6 w-6" />
          </div>
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-100">
              Cheapest of the 5 Core Options
            </div>
            <div className="text-xl font-bold">{costComparison.cheapestOption.name}</div>
            <div className="text-xs text-emerald-100">{costComparison.cheapestOption.details}</div>
          </div>
        </div>
        <div className="text-left sm:text-right">
          <div className="text-3xl font-extrabold">
            {formatInr(costComparison.cheapestOption.totalMonthlyCostInr)}
          </div>
          <div className="text-xs text-emerald-100">per 30-day month</div>
        </div>
      </section>

      {/* Stacked Bar Chart */}
      <section className="cw-card p-5 sm:p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
          Monthly Cost Comparison Chart (Compute vs Storage vs Data Transfer)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
          Comparing On-Demand IaaS ({workload.preferredVmSize.toUpperCase()}), Reserved IaaS (40%
          off, 720 hrs), PaaS, SaaS, and On-Premise.
        </p>
        <CostComparisonChart options={costComparison.options} height={330} />
      </section>

      {/* Detailed Breakdown Table */}
      <section className="cw-card p-5 sm:p-6 overflow-x-auto">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          Detailed Monthly Cost Breakdown Table
        </h3>
        <table className="w-full text-left text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
              <th className="pb-3 font-semibold">Cloud / Hosting Option</th>
              <th className="pb-3 font-semibold text-right">Compute</th>
              <th className="pb-3 font-semibold text-right">Storage</th>
              <th className="pb-3 font-semibold text-right">Transfer</th>
              <th className="pb-3 font-semibold text-right">Total / Month</th>
              <th className="pb-3 font-semibold text-right">vs Cheapest</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {costComparison.options.map((opt) => (
              <tr
                key={opt.id}
                className={
                  opt.isCheapest
                    ? 'bg-emerald-50/70 dark:bg-emerald-950/25'
                    : 'hover:bg-slate-50 dark:hover:bg-navy-800/40'
                }
              >
                <td className="py-3.5 pr-4">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{opt.name}</span>
                    {opt.isCheapest && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase text-white">
                        Cheapest
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {opt.details}
                  </div>
                </td>
                <td className="py-3.5 text-right font-mono">{formatInr(opt.computeCostInr)}</td>
                <td className="py-3.5 text-right font-mono">{formatInr(opt.storageCostInr)}</td>
                <td className="py-3.5 text-right font-mono">{formatInr(opt.transferCostInr)}</td>
                <td className="py-3.5 text-right font-mono font-bold text-slate-900 dark:text-white">
                  {formatInr(opt.totalMonthlyCostInr)}
                </td>
                <td className="py-3.5 text-right text-xs font-semibold">
                  {opt.isCheapest ? (
                    <span className="text-emerald-600 dark:text-emerald-400">Baseline (0%)</span>
                  ) : (
                    <span className="text-slate-600 dark:text-slate-400">
                      +{opt.percentMoreThanCheapest}%
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {/* All IaaS Sizes Matrix */}
      <section className="cw-card p-5 sm:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Layers className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            IaaS Size Matrix (Small vs Medium vs Large)
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['small', 'medium', 'large'] as VmSizeKey[]).map((size) => {
            const vm = ABES_RATE_CARD.iaas[size];
            const od = costComparison.iaasAllSizes.onDemand[size];
            const res = costComparison.iaasAllSizes.reserved[size];
            return (
              <div
                key={size}
                className={`rounded-xl border p-4 ${
                  workload.preferredVmSize === size
                    ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                <div className="text-sm font-bold text-slate-900 dark:text-white">{vm.label}</div>
                <div className="text-xs text-slate-500 mt-0.5">
                  ₹{vm.hourlyRateInr}/hr · {vm.capacityRps} req/s capacity
                </div>
                <div className="mt-3 space-y-1.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-slate-500">On-Demand Total</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatInr(od.totalMonthlyCostInr)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">Reserved Total (40% off)</span>
                    <span className="font-bold text-slate-900 dark:text-white">
                      {formatInr(res.totalMonthlyCostInr)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bonus Features Grid: Mixed Plan + Break-Even Analysis */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Bonus B: Mixed IaaS Plan */}
        <div className="cw-card p-5 sm:p-6 space-y-4">
          <span className="inline-flex rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
            Bonus Feature · Mixed Plan Optimizer
          </span>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Reserved Base + On-Demand Peak
          </h3>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Evaluates every feasible combination of reserved base instances (0 to peak) across
            Small, Medium, and Large VMs to find the lowest possible monthly IaaS bill.
          </p>

          <div className="rounded-xl bg-slate-50 dark:bg-navy-950/70 p-4 border border-slate-200 dark:border-slate-800 space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Optimal VM Tier</span>
              <span className="font-bold">{costComparison.mixedPlan.vmSize.toUpperCase()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Reserved Base VMs</span>
              <span className="font-bold">
                {costComparison.mixedPlan.reservedInstances} of{' '}
                {costComparison.mixedPlan.peakTotalInstances} peak
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Reserved Compute</span>
              <span className="font-mono">
                {formatInr(costComparison.mixedPlan.reservedMonthlyComputeInr)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">On-Demand Spillover</span>
              <span className="font-mono">
                {formatInr(costComparison.mixedPlan.onDemandSpilloverComputeInr)}
              </span>
            </div>
            <div className="flex justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
              <span className="font-semibold">Total Monthly Cost</span>
              <span className="font-bold text-emerald-600 dark:text-emerald-400">
                {formatInr(costComparison.mixedPlan.totalMonthlyCostInr)}
              </span>
            </div>
          </div>

          <div className="text-xs text-blue-700 dark:text-blue-300 font-medium">
            Saves {formatInr(costComparison.mixedPlan.savingsVsOnDemandInr)}/mo vs pure On-Demand
            and {formatInr(costComparison.mixedPlan.savingsVsReservedInr)}/mo vs pure Reserved.
          </div>
        </div>

        {/* Bonus A: Break-Even Chart */}
        <div className="cw-card p-5 sm:p-6 xl:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                <TrendingUp className="h-3 w-3" />
                Bonus Feature · Break-Even Analysis
              </span>
              <h3 className="mt-2 text-lg font-bold text-slate-900 dark:text-white">
                On-Premise vs Cloud Cumulative Spend
              </h3>
            </div>
            <div className="rounded-xl bg-slate-100 dark:bg-navy-950 px-3.5 py-2 text-right">
              <div className="text-[11px] text-slate-500">Break-Even Point</div>
              <div className="text-sm font-bold text-slate-900 dark:text-white">
                {costComparison.breakEven.breakEvenMonth
                  ? `Month ${costComparison.breakEven.breakEvenMonth}`
                  : 'Never (Cloud Cheaper)'}
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400">
            {costComparison.breakEven.summary}
          </p>

          <BreakEvenChart breakEven={costComparison.breakEven} height={290} />
        </div>
      </section>
    </div>
  );
}
