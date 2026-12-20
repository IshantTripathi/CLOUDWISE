'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Compass,
  Database,
  Download,
  IndianRupee,
  Server,
  Sliders,
} from 'lucide-react';
import { useWorkload } from '@/context/WorkloadContext';
import { CostComparisonChart, TrafficCurveChart } from '@/components/Charts';
import { formatDateTime, formatInr } from '@/lib/format';
import { exportScenarioPdf } from '@/lib/pdf-export';
import { SavedScenarioSummary } from '@/types/cloudwise';

export default function DashboardPage() {
  const { workload, estimate } = useWorkload();
  const [recentScenarios, setRecentScenarios] = useState<SavedScenarioSummary[]>([]);
  const [loadingScenarios, setLoadingScenarios] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function loadRecent() {
      try {
        setLoadingScenarios(true);
        const res = await fetch('/api/scenarios');
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          throw new Error(data.error || 'Could not load saved scenarios.');
        }
        const data = await res.json();
        if (active) {
          setRecentScenarios((data.scenarios || []).slice(0, 5));
          setDbError(null);
        }
      } catch (err) {
        if (active) {
          setDbError(err instanceof Error ? err.message : 'Database unavailable');
        }
      } finally {
        if (active) setLoadingScenarios(false);
      }
    }
    loadRecent();
    return () => {
      active = false;
    };
  }, []);

  const { recommendation, costComparison, elasticity } = estimate;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="rounded-2xl bg-gradient-to-r from-navy-950 via-navy-800 to-blue-700 p-6 sm:p-8 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold text-blue-200 border border-white/15">
              ABES Cloud Hackathon 2026 · Problem 2
            </div>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
              CloudWise Service Model &amp; Cost Advisor
            </h2>
            <p className="mt-2 text-sm sm:text-base text-blue-100/90 leading-relaxed">
              Analyze startup &amp; campus workloads against the ABES Cloud Rate Card, compare
              IaaS, PaaS, SaaS, and On-Premise economics, and simulate 24-hour elastic scaling with
              1-hour scale-up delay.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              href="/estimator"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-navy-950 shadow-sm hover:bg-blue-50 transition"
            >
              <Sliders className="h-4 w-4" />
              Configure Workload
            </Link>
            <button
              type="button"
              onClick={() => exportScenarioPdf(estimate)}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 px-4 py-2.5 text-sm font-semibold text-white border border-white/20 hover:bg-white/25 transition"
            >
              <Download className="h-4 w-4" />
              Export PDF Report
            </button>
          </div>
        </div>
      </section>

      {/* Top 4 KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="cw-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Recommended Model
            </span>
            <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            {recommendation.serviceModel}
          </div>
          <div className="mt-1 text-xs font-medium text-blue-600 dark:text-blue-400">
            {recommendation.deploymentModel}
          </div>
          <Link
            href="/recommendation"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300"
          >
            View reasoning <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="cw-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Cheapest Monthly Option
            </span>
            <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            {formatInr(costComparison.cheapestOption.totalMonthlyCostInr)}
          </div>
          <div className="mt-1 text-xs font-medium text-emerald-600 dark:text-emerald-400 truncate">
            {costComparison.cheapestOption.name}
          </div>
          <Link
            href="/cost-comparison"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300"
          >
            Compare all 5 options <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="cw-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Elasticity Savings
            </span>
            <Activity className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            {formatInr(elasticity.monthlyMoneySavedInr)}/mo
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            {elasticity.overProvisioningWastePct}% fixed-peak waste avoided
          </div>
          <Link
            href="/simulator"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300"
          >
            Open simulator <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="cw-card p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              SLA Breach Hours (24h)
            </span>
            <AlertTriangle
              className={`h-4 w-4 ${
                elasticity.slaBreachHoursCount > 0 ? 'text-rose-500' : 'text-emerald-500'
              }`}
            />
          </div>
          <div className="mt-2.5 text-2xl font-bold text-slate-900 dark:text-white">
            {elasticity.slaBreachHoursCount} hr{elasticity.slaBreachHoursCount === 1 ? '' : 's'}
          </div>
          <div className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Peak: {costComparison.peakRps} req/s · {elasticity.peakRequiredInstances} VMs
          </div>
          <Link
            href="/simulator"
            className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-blue-600 dark:text-slate-300"
          >
            Inspect delay impact <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="cw-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                24-Hour Traffic Curve
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Active workload: {workload.name} ({workload.users.toLocaleString('en-IN')} users)
              </p>
            </div>
            <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/80 dark:text-blue-300">
              Avg {costComparison.avgRps} req/s
            </span>
          </div>
          <TrafficCurveChart hourlyTraffic={workload.hourlyTraffic} height={270} />
        </div>

        <div className="cw-card p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Monthly Cost Breakdown (Compute + Storage + Transfer)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                30-day month (720 hours) · Selected IaaS Tier: {workload.preferredVmSize.toUpperCase()}
              </p>
            </div>
            <BarChart3 className="h-4 w-4 text-slate-400" />
          </div>
          <CostComparisonChart options={costComparison.options} height={270} />
        </div>
      </section>

      {/* Saved Scenarios Table + Mixed Plan Callout */}
      <section className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="cw-card p-5 sm:p-6 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Recent Saved Scenarios (PostgreSQL)
              </h3>
            </div>
            <Link
              href="/scenarios"
              className="text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
            >
              Manage &amp; Compare All →
            </Link>
          </div>

          {loadingScenarios ? (
            <div className="py-8 text-center text-sm text-slate-500">
              Loading saved scenarios from PostgreSQL...
            </div>
          ) : dbError ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
              {dbError}
            </div>
          ) : recentScenarios.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 p-8 text-center">
              <Server className="h-8 w-8 mx-auto text-slate-400" />
              <p className="mt-2 text-sm font-medium text-slate-700 dark:text-slate-300">
                No saved scenarios yet
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Configure a workload in the Estimator and click Save Scenario to persist it in
                PostgreSQL.
              </p>
              <Link href="/estimator" className="cw-btn-primary mt-4">
                Create First Scenario
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
                    <th className="pb-2.5 font-semibold">Scenario</th>
                    <th className="pb-2.5 font-semibold">Recommendation</th>
                    <th className="pb-2.5 font-semibold">Cheapest Cost</th>
                    <th className="pb-2.5 font-semibold">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {recentScenarios.map((sc) => (
                    <tr
                      key={sc.id}
                      className="hover:bg-slate-50 dark:hover:bg-navy-800/40 transition"
                    >
                      <td className="py-3 pr-3">
                        <Link
                          href={`/scenario/${sc.id}`}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400"
                        >
                          {sc.name}
                        </Link>
                        <div className="text-xs text-slate-500">
                          {sc.users.toLocaleString('en-IN')} users · Peak {sc.peakRps} req/s
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <span className="inline-flex rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                          {sc.recommendedServiceModel} · {sc.recommendedDeploymentModel}
                        </span>
                      </td>
                      <td className="py-3 pr-3 font-semibold text-slate-900 dark:text-white">
                        {formatInr(sc.cheapestMonthlyCostInr)}
                      </td>
                      <td className="py-3 text-xs text-slate-500 dark:text-slate-400">
                        {formatDateTime(sc.updatedAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Optimization Snapshot */}
        <div className="cw-card p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
              Bonus Optimization
            </span>
            <h3 className="mt-3 text-base font-bold text-slate-900 dark:text-white">
              Optimal Mixed IaaS Plan
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Reserved instances for steady base load + On-Demand for hourly peaks.
            </p>
            <div className="mt-4 rounded-xl bg-slate-50 dark:bg-navy-950/70 p-4 border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Best VM Tier</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {costComparison.mixedPlan.vmSize.toUpperCase()}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Reserved Base</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {costComparison.mixedPlan.reservedInstances} VM(s)
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Mixed Monthly Total</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                  {formatInr(costComparison.mixedPlan.totalMonthlyCostInr)}
                </span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-slate-500">Savings vs On-Demand</span>
                <span className="font-semibold text-blue-600 dark:text-blue-400">
                  {formatInr(costComparison.mixedPlan.savingsVsOnDemandInr)}/mo (
                  {costComparison.mixedPlan.savingsPercentVsOnDemand}%)
                </span>
              </div>
            </div>
            <div className="mt-4 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>Break-even:</strong> {costComparison.breakEven.summary}
            </div>
          </div>
          <Link href="/cost-comparison" className="cw-btn-secondary mt-5 w-full">
            View Mixed Plan &amp; Break-Even Chart
          </Link>
        </div>
      </section>
    </div>
  );
}
