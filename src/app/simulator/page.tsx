'use client';

import React, { useState } from 'react';
import { Activity, AlertTriangle, IndianRupee, Percent, Server, Sliders } from 'lucide-react';
import { ABES_RATE_CARD, SYSTEM_PARAMETERS, VmSizeKey } from '@/config/cloudwise.config';
import { useWorkload } from '@/context/WorkloadContext';
import { ElasticityChart, TrafficCurveChart } from '@/components/Charts';
import { formatInr } from '@/lib/format';
import { simulateElasticity } from '@/lib/elasticity-simulator';

export default function ElasticitySimulatorPage() {
  const { workload, setWorkload } = useWorkload();
  const [trafficScale, setTrafficScale] = useState<number>(1);

  const scaledTraffic = workload.hourlyTraffic.map((v) => Math.round(v * trafficScale));
  const sim = simulateElasticity(scaledTraffic, workload.preferredVmSize);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            24-Hour Elasticity Simulator
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Target utilization: <strong>{SYSTEM_PARAMETERS.targetUtilization * 100}%</strong> · Min
            instances: <strong>{SYSTEM_PARAMETERS.minInstances}</strong> · Scale-up delay:{' '}
            <strong>{SYSTEM_PARAMETERS.scaleUpDelayHours} hour</strong>.
          </p>
        </div>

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
              {ABES_RATE_CARD.iaas[size].key} ({ABES_RATE_CARD.iaas[size].capacityRps} r/s)
            </button>
          ))}
        </div>
      </div>

      {/* Interactive Stress Multiplier */}
      <section className="cw-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Sliders className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0" />
          <div>
            <div className="text-sm font-bold text-slate-900 dark:text-white">
              Interactive Traffic Surge Multiplier ({trafficScale.toFixed(1)}×)
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Drag to stress-test sudden spikes (e.g., exam results or flash sales) and observe how
              the 1-hour scale-up delay triggers SLA breaches.
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3 min-w-[220px]">
          <input
            type="range"
            min={0.5}
            max={3.0}
            step={0.1}
            value={trafficScale}
            onChange={(e) => setTrafficScale(Number(e.target.value))}
            className="w-full accent-blue-600"
          />
          <button
            type="button"
            onClick={() => setTrafficScale(1)}
            className="cw-btn-secondary text-xs py-1 px-2.5 shrink-0"
          >
            Reset
          </button>
        </div>
      </section>

      {/* KPI Metrics */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="cw-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Over-Provisioning Waste</span>
            <Percent className="h-4 w-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {sim.overProvisioningWastePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Fixed peak ({sim.fixedPeakInstanceHoursPerDay} VM-hrs/day) vs elastic demand (
            {sim.totalRequiredInstanceHoursPerDay} VM-hrs/day)
          </div>
        </div>

        <div className="cw-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Money Saved by Scaling</span>
            <IndianRupee className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatInr(sim.monthlyMoneySavedInr)}/mo
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Fixed: {formatInr(sim.fixedMonthlyComputeInr)} → Elastic:{' '}
            {formatInr(sim.elasticMonthlyComputeInr)}
          </div>
        </div>

        <div className="cw-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>SLA Breach Hours</span>
            <AlertTriangle
              className={`h-4 w-4 ${
                sim.slaBreachHoursCount > 0 ? 'text-rose-500' : 'text-emerald-500'
              }`}
            />
          </div>
          <div
            className={`mt-2 text-2xl font-bold ${
              sim.slaBreachHoursCount > 0
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-emerald-600'
            }`}
          >
            {sim.slaBreachHoursCount} hr{sim.slaBreachHoursCount === 1 ? '' : 's'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {sim.slaBreachHours.length > 0
              ? `Hours: ${sim.slaBreachHours.map((h) => `${String(h).padStart(2, '0')}:00`).join(', ')}`
              : 'Zero SLA breaches detected'}
          </div>
        </div>

        <div className="cw-card p-5">
          <div className="flex items-center justify-between text-xs font-semibold uppercase text-slate-500">
            <span>Peak Instances Needed</span>
            <Server className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
            {sim.peakRequiredInstances} VM{sim.peakRequiredInstances === 1 ? '' : 's'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Peak {sim.peakTrafficRps} req/s · Effective {sim.instanceCapacityRps * 0.7} req/s per VM
          </div>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="cw-card p-5 sm:p-6">
          <div className="flex items-center gap-2 mb-1">
            <Activity className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Required vs Actual Available vs Fixed-Peak Instances
            </h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Red dots mark SLA breach hours where the 1-hour scale-up delay leaves available capacity
            below required demand.
          </p>
          <ElasticityChart hourlyData={sim.hourlyData} height={330} />
        </div>

        <div className="cw-card p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
            Simulated 24-Hour Traffic Input
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Formula: MAX(1, CEILING(req/s ÷ ({sim.instanceCapacityRps} × 0.70)))
          </p>
          <TrafficCurveChart hourlyTraffic={scaledTraffic} height={330} />
        </div>
      </section>

      {/* Hour-by-Hour Table */}
      <section className="cw-card p-5 sm:p-6 overflow-x-auto">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          Hour-by-Hour Elasticity Simulation Table (00:00 – 23:00)
        </h3>
        <table className="w-full text-left text-xs sm:text-sm min-w-[780px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500 dark:text-slate-400">
              <th className="pb-2.5 font-semibold">Hour</th>
              <th className="pb-2.5 font-semibold text-right">Traffic (req/s)</th>
              <th className="pb-2.5 font-semibold text-right">Required VMs</th>
              <th className="pb-2.5 font-semibold text-right">Available VMs</th>
              <th className="pb-2.5 font-semibold text-right">Fixed Peak</th>
              <th className="pb-2.5 font-semibold text-right">Utilization</th>
              <th className="pb-2.5 font-semibold">Scaling Event</th>
              <th className="pb-2.5 font-semibold">SLA Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
            {sim.hourlyData.map((row) => (
              <tr
                key={row.hour}
                className={
                  row.isSlaBreach
                    ? 'bg-rose-50/80 dark:bg-rose-950/30'
                    : 'hover:bg-slate-50 dark:hover:bg-navy-800/30'
                }
              >
                <td className="py-2.5 font-mono font-semibold">{row.label}</td>
                <td className="py-2.5 text-right font-mono">{row.trafficRps}</td>
                <td className="py-2.5 text-right font-mono font-semibold">
                  {row.requiredInstances}
                </td>
                <td className="py-2.5 text-right font-mono font-semibold">
                  {row.availableInstances}
                </td>
                <td className="py-2.5 text-right font-mono text-slate-500">
                  {row.fixedPeakInstances}
                </td>
                <td className="py-2.5 text-right font-mono">{row.utilizationPct}%</td>
                <td className="py-2.5">
                  <span className="rounded-md bg-slate-100 dark:bg-navy-800 px-2 py-0.5 text-xs font-medium capitalize">
                    {row.scaleAction.replace(/-/g, ' ')}
                  </span>
                </td>
                <td className="py-2.5">
                  {row.isSlaBreach ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      SLA BREACH
                    </span>
                  ) : (
                    <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                      Healthy
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
