'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  CheckCircle2,
  Database,
  Play,
  RotateCcw,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import {
  ABES_RATE_CARD,
  VmSizeKey,
  WORKLOAD_TEMPLATES,
  WorkloadTemplate,
  WorkloadType,
} from '@/config/cloudwise.config';
import { useWorkload } from '@/context/WorkloadContext';
import { TrafficCurveChart } from '@/components/Charts';
import { workloadInputSchema } from '@/lib/validation';
import { formatInr } from '@/lib/format';

const WORKLOAD_TYPE_OPTIONS: Array<{ value: WorkloadType; label: string }> = [
  { value: 'custom_web_app', label: 'Custom Web / API Application' },
  { value: 'erp_portal', label: 'College ERP / Academic Portal' },
  { value: 'delivery_realtime', label: 'Real-Time Delivery / Consumer Startup' },
  { value: 'ready_made_saas', label: 'Ready-to-Use Business Software (CRM / Helpdesk)' },
  { value: 'campus_research', label: 'Campus AI / Systems Research Lab' },
  { value: 'high_security_system', label: 'High-Security / Regulated System' },
];

export default function EstimatorPage() {
  const router = useRouter();
  const { workload, setWorkload, estimate } = useWorkload();

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    message: string;
    scenarioId?: string;
  } | null>(null);

  const applyTemplate = (tpl: WorkloadTemplate) => {
    const avgRps =
      Math.round((tpl.hourlyTraffic.reduce((s, v) => s + v, 0) / 24) * 100) / 100;
    setWorkload({
      name: tpl.name,
      description: tpl.description,
      users: tpl.users,
      avgRps,
      storageGb: tpl.storageGb,
      dataTransferOutGb: tpl.dataTransferOutGb,
      needsOsControl: tpl.needsOsControl,
      dataOnCampus: tpl.dataOnCampus,
      workloadType: tpl.workloadType,
      preferredVmSize: tpl.preferredVmSize,
      hourlyTraffic: [...tpl.hourlyTraffic],
    });
    setErrors({});
    setStatusBanner({
      type: 'success',
      message: `Loaded "${tpl.name}" template. All recommendations and costs updated live.`,
    });
  };

  const updateHour = (hour: number, raw: string) => {
    const num = raw === '' ? 0 : Number(raw);
    const safeNum = Number.isNaN(num) ? 0 : Math.max(0, num);
    setWorkload((prev) => {
      const nextTraffic = [...prev.hourlyTraffic];
      nextTraffic[hour] = safeNum;
      const avgRps =
        Math.round((nextTraffic.reduce((s, v) => s + v, 0) / 24) * 100) / 100;
      return { ...prev, hourlyTraffic: nextTraffic, avgRps };
    });
  };

  const fillFlatTraffic = () => {
    const base = Math.max(10, Math.round(workload.avgRps || 100));
    setWorkload((prev) => ({
      ...prev,
      hourlyTraffic: Array(24).fill(base),
      avgRps: base,
    }));
  };

  const validateForm = () => {
    const parsed = workloadInputSchema.safeParse(workload);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path.join('.') || 'form';
        nextErrors[key] = issue.message;
      }
      setErrors(nextErrors);
      setStatusBanner({
        type: 'error',
        message: 'Please fix the highlighted validation errors before saving.',
      });
      return null;
    }
    setErrors({});
    return parsed.data;
  };

  const handleSaveScenario = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = validateForm();
    if (!valid) return;

    try {
      setSaving(true);
      setStatusBanner(null);
      const res = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(valid),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save scenario.');
      }
      setStatusBanner({
        type: 'success',
        message: `Scenario "${data.scenario.name}" saved to PostgreSQL!`,
        scenarioId: data.scenario.id,
      });
    } catch (err) {
      setStatusBanner({
        type: 'error',
        message: err instanceof Error ? err.message : 'Unable to save scenario.',
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Workload Estimator</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Define your application profile and 24-hour traffic curve, or start from an ABES startup
            template.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => router.push('/cost-comparison')}
            className="cw-btn-secondary"
          >
            <Play className="h-4 w-4" />
            View Cost Breakdown
          </button>
        </div>
      </div>

      {/* Predefined Templates */}
      <section className="cw-card p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Quick-Load Predefined Workload Templates
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {WORKLOAD_TEMPLATES.map((tpl) => {
            const selected = workload.name === tpl.name;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl)}
                className={`text-left rounded-xl p-3.5 border transition ${
                  selected
                    ? 'border-blue-600 bg-blue-50/80 dark:border-blue-500 dark:bg-blue-950/50'
                    : 'border-slate-200 hover:border-blue-400 bg-slate-50/60 dark:border-slate-800 dark:bg-navy-950/40'
                }`}
              >
                <div className="text-xs font-bold text-slate-900 dark:text-white">{tpl.name}</div>
                <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                  {tpl.description}
                </div>
                <div className="mt-2 text-[11px] font-medium text-blue-600 dark:text-blue-400">
                  {tpl.users.toLocaleString('en-IN')} users · Peak {Math.max(...tpl.hourlyTraffic)}{' '}
                  r/s
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {statusBanner && (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl p-4 text-sm border ${
            statusBanner.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200'
              : 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {statusBanner.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{statusBanner.message}</span>
          </div>
          {statusBanner.scenarioId && (
            <button
              type="button"
              onClick={() => router.push(`/scenario/${statusBanner.scenarioId}`)}
              className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              Open Shareable URL →
            </button>
          )}
        </div>
      )}

      <form onSubmit={handleSaveScenario} className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Left & Middle: Core Inputs + 24-Hour Grid */}
        <div className="xl:col-span-2 space-y-6">
          <div className="cw-card p-5 sm:p-6 space-y-5">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Application &amp; Capacity Requirements
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Application / Workload Name *
                </label>
                <input
                  type="text"
                  value={workload.name}
                  onChange={(e) => setWorkload((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., ABES Attendance & Exam Portal"
                  className="cw-input"
                />
                {errors.name && <p className="mt-1 text-xs text-rose-600">{errors.name}</p>}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Short Description (optional)
                </label>
                <input
                  type="text"
                  value={workload.description ?? ''}
                  onChange={(e) => setWorkload((p) => ({ ...p, description: e.target.value }))}
                  placeholder="Briefly describe the workload purpose..."
                  className="cw-input"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Number of Users *
                </label>
                <input
                  type="number"
                  min={1}
                  value={workload.users}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, users: Math.max(0, Number(e.target.value)) }))
                  }
                  className="cw-input"
                />
                {errors.users && <p className="mt-1 text-xs text-rose-600">{errors.users}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Average Requests/Second (auto-synced with curve)
                </label>
                <input
                  type="number"
                  min={0}
                  step="0.1"
                  value={workload.avgRps}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, avgRps: Math.max(0, Number(e.target.value)) }))
                  }
                  className="cw-input"
                />
                {errors.avgRps && <p className="mt-1 text-xs text-rose-600">{errors.avgRps}</p>}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Storage Required (GB) · ₹2/GB-month *
                </label>
                <input
                  type="number"
                  min={0}
                  value={workload.storageGb}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, storageGb: Math.max(0, Number(e.target.value)) }))
                  }
                  className="cw-input"
                />
                {errors.storageGb && (
                  <p className="mt-1 text-xs text-rose-600">{errors.storageGb}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Monthly Data Transfer Out (GB) · ₹5/GB *
                </label>
                <input
                  type="number"
                  min={0}
                  value={workload.dataTransferOutGb}
                  onChange={(e) =>
                    setWorkload((p) => ({
                      ...p,
                      dataTransferOutGb: Math.max(0, Number(e.target.value)),
                    }))
                  }
                  className="cw-input"
                />
                {errors.dataTransferOutGb && (
                  <p className="mt-1 text-xs text-rose-600">{errors.dataTransferOutGb}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  Workload Category
                </label>
                <select
                  value={workload.workloadType}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, workloadType: e.target.value as WorkloadType }))
                  }
                  className="cw-input"
                >
                  {WORKLOAD_TYPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
                  IaaS VM Tier for Comparison &amp; Simulation
                </label>
                <select
                  value={workload.preferredVmSize}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, preferredVmSize: e.target.value as VmSizeKey }))
                  }
                  className="cw-input"
                >
                  {Object.values(ABES_RATE_CARD.iaas).map((vm) => (
                    <option key={vm.key} value={vm.key}>
                      {vm.label} — ₹{vm.hourlyRateInr}/hr ({vm.capacityRps} req/s)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Constraint Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-navy-800/40">
                <input
                  type="checkbox"
                  checked={workload.needsOsControl}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, needsOsControl: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    OS-Level Control Required
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Root SSH, custom kernel modules, or custom OS packages (favors IaaS).
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-3 rounded-xl border border-slate-200 dark:border-slate-800 p-4 cursor-pointer hover:bg-slate-50 dark:hover:bg-navy-800/40">
                <input
                  type="checkbox"
                  checked={workload.dataOnCampus}
                  onChange={(e) =>
                    setWorkload((p) => ({ ...p, dataOnCampus: e.target.checked }))
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <div>
                  <div className="text-sm font-semibold text-slate-900 dark:text-white">
                    Data Must Remain on Campus
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Strict institutional residency requirement (favors Private or Hybrid Cloud).
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* 24-Hour Traffic Curve Editor */}
          <div className="cw-card p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  24-Hour Traffic Curve (Requests per Second)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Enter exact req/s for each hour (00:00 to 23:00). Used for cost &amp; elasticity
                  simulation.
                </p>
              </div>
              <button
                type="button"
                onClick={fillFlatTraffic}
                className="cw-btn-secondary text-xs py-1.5 px-3"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Set Flat Curve
              </button>
            </div>

            <TrafficCurveChart hourlyTraffic={workload.hourlyTraffic} height={220} />

            <div className="grid grid-cols-3 sm:grid-cols-6 md:grid-cols-8 gap-2.5">
              {workload.hourlyTraffic.map((val, hour) => (
                <div key={hour}>
                  <label className="block text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                    {String(hour).padStart(2, '0')}:00
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={val}
                    onChange={(e) => updateHour(hour, e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-navy-950 px-2 py-1.5 text-xs font-mono text-slate-900 dark:text-white focus:border-blue-500 focus:outline-none"
                  />
                </div>
              ))}
            </div>
            {errors.hourlyTraffic && (
              <p className="text-xs text-rose-600">{errors.hourlyTraffic}</p>
            )}
          </div>
        </div>

        {/* Right Column: Live Summary & Save Action */}
        <div className="space-y-6">
          <div className="cw-card p-5 sm:p-6 sticky top-20 space-y-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Live Estimate Preview
              </span>
              <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                {estimate.recommendation.serviceModel} on {estimate.recommendation.deploymentModel}
              </h3>
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {estimate.recommendation.serviceReason}
              </p>
            </div>

            <div className="space-y-2.5 border-y border-slate-200 dark:border-slate-800 py-4 text-sm">
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Peak Traffic</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {estimate.costComparison.peakRps} req/s
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Cheapest Option</span>
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                  {formatInr(estimate.costComparison.cheapestOption.totalMonthlyCostInr)}/mo
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">Mixed IaaS Best</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {formatInr(estimate.costComparison.mixedPlan.totalMonthlyCostInr)}/mo
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500 dark:text-slate-400">SLA Breach Hours</span>
                <span
                  className={`font-semibold ${
                    estimate.elasticity.slaBreachHoursCount > 0
                      ? 'text-rose-600 dark:text-rose-400'
                      : 'text-emerald-600'
                  }`}
                >
                  {estimate.elasticity.slaBreachHoursCount} hr(s)
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              <button type="submit" disabled={saving} className="cw-btn-primary w-full">
                <Database className="h-4 w-4" />
                {saving ? 'Saving to PostgreSQL...' : 'Save Scenario to Database'}
              </button>
              <button
                type="button"
                onClick={() => router.push('/simulator')}
                className="cw-btn-secondary w-full"
              >
                Open Elasticity Simulator →
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
