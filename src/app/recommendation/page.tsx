'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Compass,
  Layers,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { useWorkload } from '@/context/WorkloadContext';

export default function RecommendationPage() {
  const { workload, estimate } = useWorkload();
  const { recommendation, costComparison } = estimate;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Cloud Recommendation Engine
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Transparent rule-based recommendation for <strong>{workload.name}</strong> (
            {workload.users.toLocaleString('en-IN')} users · Peak {costComparison.peakRps} req/s).
          </p>
        </div>
        <Link href="/how-we-decide" className="cw-btn-secondary">
          <BookOpen className="h-4 w-4" />
          View All Rules (How We Decide)
        </Link>
      </div>

      {/* Conflict Resolution Notice */}
      {recommendation.conflictNotes.length > 0 && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 dark:border-amber-800 dark:bg-amber-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Requirement Conflict Automatically Resolved
              </div>
              {recommendation.conflictNotes.map((note, idx) => (
                <p key={idx} className="text-sm text-amber-800 dark:text-amber-300">
                  {note}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Primary Two Recommendation Cards */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Service Model Card */}
        <div className="cw-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-800 dark:bg-blue-950 dark:text-blue-300">
              <Layers className="h-3.5 w-3.5" />
              Recommended Service Model
            </span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {recommendation.serviceModel}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {recommendation.serviceReason}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-4 border border-emerald-200/70 dark:border-emerald-900/50">
              <div className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-2">
                Advantages
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {recommendation.servicePros.map((pro, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 p-4 border border-rose-200/70 dark:border-rose-900/50">
              <div className="text-xs font-bold uppercase text-rose-700 dark:text-rose-400 mb-2">
                Trade-offs &amp; Limitations
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {recommendation.serviceCons.map((con, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Deployment Model Card */}
        <div className="cw-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-100 px-3 py-1 text-xs font-bold text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Recommended Deployment Model
            </span>
          </div>
          <div>
            <h3 className="text-3xl font-extrabold text-slate-900 dark:text-white">
              {recommendation.deploymentModel}
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {recommendation.deploymentReason}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 p-4 border border-emerald-200/70 dark:border-emerald-900/50">
              <div className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400 mb-2">
                Advantages
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {recommendation.deploymentPros.map((pro, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{pro}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl bg-rose-50/70 dark:bg-rose-950/30 p-4 border border-rose-200/70 dark:border-rose-900/50">
              <div className="text-xs font-bold uppercase text-rose-700 dark:text-rose-400 mb-2">
                Trade-offs &amp; Limitations
              </div>
              <ul className="space-y-2 text-xs text-slate-700 dark:text-slate-300">
                {recommendation.deploymentCons.map((con, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <XCircle className="h-3.5 w-3.5 text-rose-600 shrink-0 mt-0.5" />
                    <span>{con}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Triggered Rule Trace */}
      <section className="cw-card p-6">
        <div className="flex items-center gap-2 mb-4">
          <Compass className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Decision Rule Execution Trace
          </h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendation.triggeredRules.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4 bg-slate-50/70 dark:bg-navy-950/60"
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-blue-600 dark:text-blue-400">
                  Rule {rule.id} (Priority {rule.priority})
                </span>
                <span className="rounded-md bg-blue-600/10 px-2 py-0.5 text-xs font-semibold text-blue-700 dark:text-blue-300">
                  {rule.effect}
                </span>
              </div>
              <div className="mt-1.5 text-sm font-bold text-slate-900 dark:text-white">
                {rule.title}
              </div>
              <div className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400">
                Matched: {rule.condition}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Alternative Recommendations */}
      <section className="cw-card p-6">
        <h3 className="text-base font-bold text-slate-900 dark:text-white mb-4">
          Alternative Options to Consider
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {recommendation.alternatives.map((alt, i) => (
            <div
              key={i}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900 dark:text-white">
                  {alt.model}
                </span>
                <span className="text-[11px] uppercase font-semibold text-slate-500">
                  {alt.category}
                </span>
              </div>
              <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {alt.whenToChoose}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
