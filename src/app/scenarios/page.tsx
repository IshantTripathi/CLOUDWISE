'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeftRight,
  Check,
  Copy,
  Database,
  ExternalLink,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SavedScenarioDetail, SavedScenarioSummary } from '@/types/cloudwise';
import { formatDateTime, formatInr } from '@/lib/format';

interface ComparePayload {
  scenarioA: SavedScenarioDetail;
  scenarioB: SavedScenarioDetail;
  comparison: {
    cheaperScenarioId: string;
    monthlyCostDifferenceInr: number;
    slaBreachDifference: number;
  };
}

export default function SavedScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenarioSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [compareA, setCompareA] = useState('');
  const [compareB, setCompareB] = useState('');
  const [comparing, setComparing] = useState(false);
  const [compareError, setCompareError] = useState<string | null>(null);
  const [compareResult, setCompareResult] = useState<ComparePayload | null>(null);

  const fetchScenarios = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/scenarios');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load scenarios.');
      const list: SavedScenarioSummary[] = data.scenarios || [];
      setScenarios(list);
      if (list.length >= 2 && !compareA && !compareB) {
        setCompareA(list[0].id);
        setCompareB(list[1].id);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to connect to PostgreSQL.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchScenarios();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCopyShareUrl = async (id: string) => {
    const url = `${window.location.origin}/scenario/${id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete saved scenario "${name}" permanently from PostgreSQL?`)) return;
    try {
      setDeletingId(id);
      const res = await fetch(`/api/scenarios/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Failed to delete scenario.');
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
      if (compareA === id) setCompareA('');
      if (compareB === id) setCompareB('');
      if (compareResult?.scenarioA.id === id || compareResult?.scenarioB.id === id) {
        setCompareResult(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleCompare = async () => {
    if (!compareA || !compareB) {
      setCompareError('Select two saved scenarios to compare.');
      return;
    }
    if (compareA === compareB) {
      setCompareError('Please choose two different scenarios.');
      return;
    }
    try {
      setComparing(true);
      setCompareError(null);
      const res = await fetch(
        `/api/scenarios/compare?a=${encodeURIComponent(compareA)}&b=${encodeURIComponent(compareB)}`
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Comparison failed.');
      setCompareResult(data);
    } catch (err) {
      setCompareError(err instanceof Error ? err.message : 'Comparison failed.');
    } finally {
      setComparing(false);
    }
  };

  const filtered = scenarios.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      s.recommendedServiceModel.toLowerCase().includes(search.toLowerCase()) ||
      s.recommendedDeploymentModel.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Saved Scenarios</h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Persisted in PostgreSQL with shareable <code>/scenario/[id]</code> URLs and
            side-by-side comparison.
          </p>
        </div>
        <Link href="/estimator" className="cw-btn-primary">
          <Plus className="h-4 w-4" />
          New Scenario
        </Link>
      </div>

      {/* Side-by-Side Comparison Card */}
      <section className="cw-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ArrowLeftRight className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Side-by-Side Scenario Comparison
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <select
            value={compareA}
            onChange={(e) => setCompareA(e.target.value)}
            className="cw-input"
            aria-label="Select Scenario A"
          >
            <option value="">Select Scenario A...</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatInr(s.cheapestMonthlyCostInr)}/mo)
              </option>
            ))}
          </select>

          <select
            value={compareB}
            onChange={(e) => setCompareB(e.target.value)}
            className="cw-input"
            aria-label="Select Scenario B"
          >
            <option value="">Select Scenario B...</option>
            {scenarios.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({formatInr(s.cheapestMonthlyCostInr)}/mo)
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleCompare}
            disabled={comparing || scenarios.length < 2}
            className="cw-btn-primary"
          >
            {comparing ? 'Comparing...' : 'Compare Side by Side'}
          </button>
        </div>

        {compareError && <p className="text-xs text-rose-600">{compareError}</p>}

        {compareResult && (
          <div className="mt-4 overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
            <table className="w-full text-left text-sm min-w-[600px]">
              <thead>
                <tr className="bg-slate-100 dark:bg-navy-950 text-xs uppercase text-slate-600 dark:text-slate-300">
                  <th className="p-3 font-semibold">Metric</th>
                  <th className="p-3 font-semibold">{compareResult.scenarioA.name}</th>
                  <th className="p-3 font-semibold">{compareResult.scenarioB.name}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                <tr>
                  <td className="p-3 font-medium text-slate-500">Users / Peak Traffic</td>
                  <td className="p-3">
                    {compareResult.scenarioA.users.toLocaleString('en-IN')} users ·{' '}
                    {compareResult.scenarioA.peakRps} req/s
                  </td>
                  <td className="p-3">
                    {compareResult.scenarioB.users.toLocaleString('en-IN')} users ·{' '}
                    {compareResult.scenarioB.peakRps} req/s
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-500">Recommended Architecture</td>
                  <td className="p-3 font-semibold">
                    {compareResult.scenarioA.recommendedServiceModel} ·{' '}
                    {compareResult.scenarioA.recommendedDeploymentModel}
                  </td>
                  <td className="p-3 font-semibold">
                    {compareResult.scenarioB.recommendedServiceModel} ·{' '}
                    {compareResult.scenarioB.recommendedDeploymentModel}
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-500">Cheapest Option</td>
                  <td className="p-3">
                    {compareResult.scenarioA.cheapestOption} —{' '}
                    <strong>{formatInr(compareResult.scenarioA.cheapestMonthlyCostInr)}</strong>
                  </td>
                  <td className="p-3">
                    {compareResult.scenarioB.cheapestOption} —{' '}
                    <strong>{formatInr(compareResult.scenarioB.cheapestMonthlyCostInr)}</strong>
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-500">Optimal Mixed IaaS Plan</td>
                  <td className="p-3 font-mono">
                    {formatInr(
                      compareResult.scenarioA.estimate.costComparison.mixedPlan.totalMonthlyCostInr
                    )}
                    /mo
                  </td>
                  <td className="p-3 font-mono">
                    {formatInr(
                      compareResult.scenarioB.estimate.costComparison.mixedPlan.totalMonthlyCostInr
                    )}
                    /mo
                  </td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-500">Over-Provisioning Waste</td>
                  <td className="p-3">{compareResult.scenarioA.overProvisioningWastePct}%</td>
                  <td className="p-3">{compareResult.scenarioB.overProvisioningWastePct}%</td>
                </tr>
                <tr>
                  <td className="p-3 font-medium text-slate-500">SLA Breach Hours (24h)</td>
                  <td className="p-3">{compareResult.scenarioA.slaBreachHours} hr(s)</td>
                  <td className="p-3">{compareResult.scenarioB.slaBreachHours} hr(s)</td>
                </tr>
              </tbody>
            </table>
            <div className="bg-blue-50 dark:bg-blue-950/40 px-4 py-2.5 text-xs font-medium text-blue-800 dark:text-blue-200">
              Cost Delta:{' '}
              <strong>{formatInr(compareResult.comparison.monthlyCostDifferenceInr)}/month</strong>{' '}
              difference between the cheapest options of these two scenarios.
            </div>
          </div>
        )}
      </section>

      {/* Scenarios List */}
      <section className="cw-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              All Persisted Scenarios ({filtered.length})
            </h3>
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name or model..."
              className="cw-input pl-9 py-2"
            />
          </div>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading scenarios from PostgreSQL...
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-200">
            {error}
          </div>
        ) : filtered.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-500">
            No matching scenarios found. Go to the Workload Estimator to create and save one.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filtered.map((sc) => (
              <div
                key={sc.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col justify-between gap-3 hover:border-blue-400 transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      href={`/scenario/${sc.id}`}
                      className="text-base font-bold text-slate-900 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                    >
                      {sc.name}
                    </Link>
                    <span className="shrink-0 rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      {sc.recommendedServiceModel}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 line-clamp-2">
                    {sc.description || `${sc.recommendedDeploymentModel} deployment profile.`}
                  </p>
                  <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-slate-50 dark:bg-navy-950/60 p-2.5 text-xs">
                    <div>
                      <div className="text-slate-500">Cheapest/mo</div>
                      <div className="font-bold text-emerald-600 dark:text-emerald-400">
                        {formatInr(sc.cheapestMonthlyCostInr)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-500">Peak RPS</div>
                      <div className="font-bold">{sc.peakRps} req/s</div>
                    </div>
                    <div>
                      <div className="text-slate-500">SLA Breaches</div>
                      <div className="font-bold">{sc.slaBreachHours} hr(s)</div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <span className="text-[11px] text-slate-400">
                    Updated {formatDateTime(sc.updatedAt)}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyShareUrl(sc.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100 dark:hover:bg-navy-800"
                    >
                      {copiedId === sc.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-500" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" /> Share URL
                        </>
                      )}
                    </button>
                    <Link
                      href={`/scenario/${sc.id}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-500"
                    >
                      <ExternalLink className="h-3.5 w-3.5" /> Open
                    </Link>
                    <button
                      type="button"
                      disabled={deletingId === sc.id}
                      onClick={() => handleDelete(sc.id, sc.name)}
                      className="inline-flex items-center justify-center rounded-lg border border-rose-200 dark:border-rose-900 p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      aria-label={`Delete ${sc.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
