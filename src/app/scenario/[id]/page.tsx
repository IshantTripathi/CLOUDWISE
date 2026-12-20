'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  Edit3,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { SavedScenarioDetail } from '@/types/cloudwise';
import { formatDateTime, formatInr } from '@/lib/format';
import { BreakEvenChart, CostComparisonChart, ElasticityChart } from '@/components/Charts';
import { exportScenarioPdf } from '@/lib/pdf-export';
import { useWorkload } from '@/context/WorkloadContext';

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { setWorkload } = useWorkload();

  const [scenario, setScenario] = useState<SavedScenarioDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editUsers, setEditUsers] = useState(100);
  const [editStorage, setEditStorage] = useState(100);
  const [editTransfer, setEditTransfer] = useState(100);
  const [editOsControl, setEditOsControl] = useState(false);
  const [editOnCampus, setEditOnCampus] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);

  const loadScenario = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/scenarios/${params.id}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Scenario not found.');
      const sc: SavedScenarioDetail = data.scenario;
      setScenario(sc);
      setEditName(sc.name);
      setEditDesc(sc.description);
      setEditUsers(sc.workload.users);
      setEditStorage(sc.workload.storageGb);
      setEditTransfer(sc.workload.dataTransferOutGb);
      setEditOsControl(sc.workload.needsOsControl);
      setEditOnCampus(sc.workload.dataOnCampus);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load scenario.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (params.id) {
      loadScenario();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.id]);

  const handleCopyLink = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scenario) return;
    try {
      setSavingEdit(true);
      const res = await fetch(`/api/scenarios/${scenario.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editName,
          description: editDesc,
          workload: {
            ...scenario.workload,
            name: editName,
            description: editDesc,
            users: editUsers,
            storageGb: editStorage,
            dataTransferOutGb: editTransfer,
            needsOsControl: editOsControl,
            dataOnCampus: editOnCampus,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update scenario.');
      setScenario(data.scenario);
      setEditOpen(false);
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async () => {
    if (!scenario) return;
    if (!window.confirm(`Delete "${scenario.name}" permanently?`)) return;
    const res = await fetch(`/api/scenarios/${scenario.id}`, { method: 'DELETE' });
    if (res.ok) {
      router.push('/scenarios');
    }
  };

  if (loading) {
    return (
      <div className="cw-card p-12 text-center text-sm text-slate-500">
        Loading persisted scenario from PostgreSQL...
      </div>
    );
  }

  if (error || !scenario) {
    return (
      <div className="cw-card p-8 text-center space-y-4">
        <div className="text-lg font-bold text-rose-600">{error || 'Scenario not found'}</div>
        <Link href="/scenarios" className="cw-btn-secondary">
          <ArrowLeft className="h-4 w-4" /> Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  const { estimate } = scenario;
  const { recommendation, costComparison, elasticity } = estimate;

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <Link
            href="/scenarios"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline dark:text-blue-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> All Saved Scenarios
          </Link>
          <h2 className="mt-1 text-2xl font-bold text-slate-900 dark:text-white">
            {scenario.name}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Shareable Scenario · Updated {formatDateTime(scenario.updatedAt)} ·{' '}
            {scenario.users.toLocaleString('en-IN')} users · Peak {scenario.peakRps} req/s
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleCopyLink} className="cw-btn-secondary text-xs">
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Link Copied' : 'Copy Shareable URL'}
          </button>
          <button
            type="button"
            onClick={() => {
              setWorkload(scenario.workload);
              router.push('/estimator');
            }}
            className="cw-btn-secondary text-xs"
          >
            Load in Estimator
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="cw-btn-secondary text-xs"
          >
            <Edit3 className="h-3.5 w-3.5" /> Edit
          </button>
          <button
            type="button"
            onClick={() => exportScenarioPdf(estimate, scenario.id)}
            className="cw-btn-primary text-xs"
          >
            <Download className="h-3.5 w-3.5" /> Export PDF
          </button>
          <button
            type="button"
            onClick={handleDelete}
            className="inline-flex items-center gap-1 rounded-xl border border-rose-200 dark:border-rose-900 px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Delete
          </button>
        </div>
      </div>

      {/* Summary KPIs */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="cw-card p-5">
          <div className="text-xs font-semibold uppercase text-slate-500">Service Model</div>
          <div className="mt-1.5 text-2xl font-bold">{recommendation.serviceModel}</div>
          <div className="mt-1 text-xs text-slate-500">{recommendation.deploymentModel}</div>
        </div>
        <div className="cw-card p-5">
          <div className="text-xs font-semibold uppercase text-slate-500">Cheapest Option</div>
          <div className="mt-1.5 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            {formatInr(costComparison.cheapestOption.totalMonthlyCostInr)}
          </div>
          <div className="mt-1 text-xs text-slate-500">{costComparison.cheapestOption.name}</div>
        </div>
        <div className="cw-card p-5">
          <div className="text-xs font-semibold uppercase text-slate-500">Mixed IaaS Best</div>
          <div className="mt-1.5 text-2xl font-bold text-blue-600 dark:text-blue-400">
            {formatInr(costComparison.mixedPlan.totalMonthlyCostInr)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {costComparison.mixedPlan.reservedInstances} reserved {costComparison.mixedPlan.vmSize}{' '}
            + peak on-demand
          </div>
        </div>
        <div className="cw-card p-5">
          <div className="text-xs font-semibold uppercase text-slate-500">SLA Breach Hours</div>
          <div className="mt-1.5 text-2xl font-bold">
            {elasticity.slaBreachHoursCount} hr(s)
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {elasticity.overProvisioningWastePct}% fixed-peak waste
          </div>
        </div>
      </section>

      {/* Recommendations & Charts */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="cw-card p-5 sm:p-6 space-y-3">
          <h3 className="text-base font-bold">Recommendation Rationale</h3>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <strong>{recommendation.serviceModel}:</strong> {recommendation.serviceReason}
          </p>
          <p className="text-sm text-slate-600 dark:text-slate-300">
            <strong>{recommendation.deploymentModel}:</strong> {recommendation.deploymentReason}
          </p>
          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <h4 className="text-xs font-bold uppercase text-slate-500 mb-3">
              Monthly Cost Breakdown
            </h4>
            <CostComparisonChart options={costComparison.options} height={260} />
          </div>
        </div>

        <div className="cw-card p-5 sm:p-6 space-y-3">
          <h3 className="text-base font-bold">24-Hour Elasticity Simulation</h3>
          <p className="text-xs text-slate-500">
            {elasticity.vmLabel} · Saves {formatInr(elasticity.monthlyMoneySavedInr)}/mo vs fixed
            peak provisioning.
          </p>
          <ElasticityChart hourlyData={elasticity.hourlyData} height={320} />
        </div>
      </section>

      {/* Break-Even Chart */}
      <section className="cw-card p-5 sm:p-6 space-y-3">
        <h3 className="text-base font-bold">On-Premise vs Cloud Break-Even Analysis</h3>
        <p className="text-xs text-slate-600 dark:text-slate-400">
          {costComparison.breakEven.summary}
        </p>
        <BreakEvenChart breakEven={costComparison.breakEven} height={280} />
      </section>

      {/* Edit Modal */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-4">
          <div className="cw-card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Edit Scenario Details</h3>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-navy-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Scenario Name</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="cw-input"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Description</label>
                <input
                  type="text"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="cw-input"
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1">Users</label>
                  <input
                    type="number"
                    min={1}
                    value={editUsers}
                    onChange={(e) => setEditUsers(Number(e.target.value))}
                    className="cw-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Storage (GB)</label>
                  <input
                    type="number"
                    min={0}
                    value={editStorage}
                    onChange={(e) => setEditStorage(Number(e.target.value))}
                    className="cw-input"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Transfer (GB)</label>
                  <input
                    type="number"
                    min={0}
                    value={editTransfer}
                    onChange={(e) => setEditTransfer(Number(e.target.value))}
                    className="cw-input"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editOsControl}
                    onChange={(e) => setEditOsControl(e.target.checked)}
                  />
                  OS-level control
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={editOnCampus}
                    onChange={(e) => setEditOnCampus(e.target.checked)}
                  />
                  Data on campus
                </label>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditOpen(false)}
                  className="cw-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={savingEdit} className="cw-btn-primary">
                  <Save className="h-4 w-4" />
                  {savingEdit ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
