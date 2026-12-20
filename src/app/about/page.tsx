'use client';

import React, { useState } from 'react';
import { Cloud, Code2, Database, Play, Server, ShieldCheck } from 'lucide-react';
import { useWorkload } from '@/context/WorkloadContext';

export default function AboutDocumentationPage() {
  const { workload } = useWorkload();
  const [healthOutput, setHealthOutput] = useState<string | null>(null);
  const [estimateOutput, setEstimateOutput] = useState<string | null>(null);
  const [testingHealth, setTestingHealth] = useState(false);
  const [testingEstimate, setTestingEstimate] = useState(false);

  const testHealth = async () => {
    try {
      setTestingHealth(true);
      const res = await fetch('/health');
      const json = await res.json();
      setHealthOutput(JSON.stringify(json, null, 2));
    } catch {
      setHealthOutput('Error calling GET /health');
    } finally {
      setTestingHealth(false);
    }
  };

  const testEstimate = async () => {
    try {
      setTestingEstimate(true);
      const res = await fetch('/api/estimate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(workload),
      });
      const json = await res.json();
      setEstimateOutput(
        JSON.stringify(
          {
            recommendation: {
              serviceModel: json.recommendation?.serviceModel,
              deploymentModel: json.recommendation?.deploymentModel,
            },
            cheapestOption: json.costComparison?.cheapestOption,
            mixedPlan: {
              vmSize: json.costComparison?.mixedPlan?.vmSize,
              reservedInstances: json.costComparison?.mixedPlan?.reservedInstances,
              totalMonthlyCostInr: json.costComparison?.mixedPlan?.totalMonthlyCostInr,
            },
            elasticitySummary: {
              slaBreachHoursCount: json.elasticity?.slaBreachHoursCount,
              overProvisioningWastePct: json.elasticity?.overProvisioningWastePct,
              monthlyMoneySavedInr: json.elasticity?.monthlyMoneySavedInr,
            },
          },
          null,
          2
        )
      );
    } catch {
      setEstimateOutput('Error calling POST /api/estimate');
    } finally {
      setTestingEstimate(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          About CloudWise &amp; API Documentation
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Built for Fundamental Cloud Computing (25VA302) · ABES Engineering College Cloud Hackathon
          2026 · Problem Statement 2.
        </p>
      </div>

      {/* Technical Architecture Table */}
      <section className="cw-card p-6 space-y-4 overflow-x-auto">
        <div className="flex items-center gap-2">
          <Cloud className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Zero-Cost Cloud Architecture
          </h3>
        </div>
        <table className="w-full text-left text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <th className="pb-2.5">Layer</th>
              <th className="pb-2.5">Service / Stack</th>
              <th className="pb-2.5">Cloud Model</th>
              <th className="pb-2.5">Why Chosen (Zero-Cost)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            <tr>
              <td className="py-2.5 font-semibold">Frontend UI</td>
              <td className="py-2.5">Next.js 14 (App Router), Tailwind CSS, Recharts on Vercel Hobby</td>
              <td className="py-2.5">PaaS</td>
              <td className="py-2.5 text-slate-600 dark:text-slate-400">
                Global CDN, automatic HTTPS, 100 GB free bandwidth, zero server maintenance.
              </td>
            </tr>
            <tr>
              <td className="py-2.5 font-semibold">Backend API</td>
              <td className="py-2.5">Next.js API Route Handlers (Vercel Serverless Functions)</td>
              <td className="py-2.5">PaaS / FaaS</td>
              <td className="py-2.5 text-slate-600 dark:text-slate-400">
                Stateless auto-scaling functions, 100,000 free invocations/month, scales to zero.
              </td>
            </tr>
            <tr>
              <td className="py-2.5 font-semibold">Database</td>
              <td className="py-2.5">Neon PostgreSQL (Free Tier) via node-postgres (pg)</td>
              <td className="py-2.5">PaaS (DBaaS)</td>
              <td className="py-2.5 text-slate-600 dark:text-slate-400">
                1 GB free PostgreSQL storage, 100 compute-hours, scale-to-zero, no credit card.
              </td>
            </tr>
            <tr>
              <td className="py-2.5 font-semibold">Source &amp; CI/CD</td>
              <td className="py-2.5">GitHub Public Repository + Vercel Git Integration</td>
              <td className="py-2.5">SaaS</td>
              <td className="py-2.5 text-slate-600 dark:text-slate-400">
                Free public repo, automatic deploy on push, commit hash exposed via /health.
              </td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* REST API Reference + Live Tester */}
      <section className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="cw-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Code2 className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              REST API Endpoints
            </h3>
          </div>
          <div className="space-y-2.5 text-xs font-mono">
            {[
              { method: 'GET', path: '/health', desc: 'Returns { roll_no, problem: 2, commit }' },
              {
                method: 'POST',
                path: '/api/estimate',
                desc: 'Validates workload JSON and returns full recommendation, cost breakdown & simulation',
              },
              { method: 'GET', path: '/api/scenarios', desc: 'Lists all saved scenarios from PostgreSQL' },
              {
                method: 'POST',
                path: '/api/scenarios',
                desc: 'Saves a new scenario + workload + estimates + simulation to PostgreSQL',
              },
              { method: 'GET', path: '/api/scenarios/[id]', desc: 'Gets full detail of one saved scenario' },
              { method: 'PUT', path: '/api/scenarios/[id]', desc: 'Updates scenario details and recomputes' },
              { method: 'DELETE', path: '/api/scenarios/[id]', desc: 'Deletes a saved scenario' },
              {
                method: 'GET',
                path: '/api/scenarios/compare?a=ID1&b=ID2',
                desc: 'Compares any two saved scenarios side by side',
              },
            ].map((ep) => (
              <div
                key={`${ep.method}-${ep.path}`}
                className="rounded-xl border border-slate-200 dark:border-slate-800 p-3"
              >
                <span className="inline-block rounded bg-blue-600 px-1.5 py-0.5 text-[10px] font-bold text-white mr-2">
                  {ep.method}
                </span>
                <span className="font-bold text-slate-900 dark:text-white">{ep.path}</span>
                <div className="mt-1 font-sans text-slate-600 dark:text-slate-400">{ep.desc}</div>
              </div>
            ))}
          </div>
        </div>

        <div className="cw-card p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Server className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Interactive Live API Tester
            </h3>
          </div>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Verify live backend responses directly against this running deployment.
          </p>

          <div className="space-y-3">
            <button
              type="button"
              onClick={testHealth}
              disabled={testingHealth}
              className="cw-btn-secondary w-full justify-between"
            >
              <span className="font-mono text-xs">GET /health</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600">
                <Play className="h-3.5 w-3.5" /> {testingHealth ? 'Running...' : 'Test'}
              </span>
            </button>
            {healthOutput && (
              <pre className="rounded-xl bg-navy-950 p-3.5 text-xs text-emerald-300 overflow-x-auto">
                {healthOutput}
              </pre>
            )}

            <button
              type="button"
              onClick={testEstimate}
              disabled={testingEstimate}
              className="cw-btn-primary w-full justify-between"
            >
              <span className="font-mono text-xs">POST /api/estimate (Active Workload)</span>
              <span className="inline-flex items-center gap-1 text-xs font-semibold">
                <Play className="h-3.5 w-3.5" /> {testingEstimate ? 'Running...' : 'Test'}
              </span>
            </button>
            {estimateOutput && (
              <pre className="rounded-xl bg-navy-950 p-3.5 text-xs text-blue-200 overflow-x-auto max-h-72">
                {estimateOutput}
              </pre>
            )}
          </div>
        </div>
      </section>

      {/* Database & Scaling Summary */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="cw-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <Database className="h-4 w-4 text-blue-600" />
            <h3 className="text-base font-bold">Normalized PostgreSQL Schema (4 Tables)</h3>
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
            <li>
              <strong>scenarios:</strong> Core UUID, scenario name, description, created/updated
              timestamps.
            </li>
            <li>
              <strong>workload_inputs:</strong> Users, avg/peak RPS, storage GB, data transfer GB,
              OS/campus flags, VM tier, and 24-hour JSONB traffic curve.
            </li>
            <li>
              <strong>cost_estimates:</strong> Recommended service &amp; deployment models,
              cheapest monthly cost, mixed plan, and break-even payload.
            </li>
            <li>
              <strong>simulation_results:</strong> Peak instances, SLA breach hours, waste %,
              monthly savings, and 24-hour simulation output.
            </li>
          </ul>
        </div>

        <div className="cw-card p-6 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <h3 className="text-base font-bold">Scaling to 800 Simultaneous Students</h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            If all 800 ABES students open CloudWise simultaneously, static Next.js assets are served
            from Vercel’s edge CDN without touching compute. Stateless <code>POST /api/estimate</code>{' '}
            calls scale horizontally across concurrent serverless function instances. The first
            bottleneck would be Neon Free Tier PostgreSQL connection limits (~100 pooled connections)
            if 800 users save scenarios in the exact same second; enabling Neon’s PgBouncer
            connection pooler (<code>-pooler</code> endpoint) and short HTTP caching on{' '}
            <code>GET /api/scenarios</code> absorbs the spike cleanly.
          </p>
        </div>
      </section>
    </div>
  );
}
