import React from 'react';
import { BookOpen, Cpu, IndianRupee, Shield } from 'lucide-react';
import { ABES_RATE_CARD, SYSTEM_PARAMETERS } from '@/config/cloudwise.config';
import { DEPLOYMENT_MODEL_RULES, SERVICE_MODEL_RULES } from '@/lib/recommendation';

export default function HowWeDecidePage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">How We Decide</h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Every rule, priority order, system parameter, and fictional rate card figure implemented
          in CloudWise — rendered directly from <code>src/lib/recommendation.ts</code> and{' '}
          <code>src/config/cloudwise.config.ts</code>.
        </p>
      </div>

      {/* System Parameters */}
      <section className="cw-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Cpu className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            System Parameters (Single Config File: src/config/cloudwise.config.ts)
          </h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-xl bg-slate-50 dark:bg-navy-950/70 p-4 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 uppercase font-semibold">Target Utilization</div>
            <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">
              {SYSTEM_PARAMETERS.targetUtilization * 100}%
            </div>
            <div className="mt-1 text-xs text-slate-500">Per VM or PaaS instance</div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-950/70 p-4 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 uppercase font-semibold">Minimum Instances</div>
            <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">
              {SYSTEM_PARAMETERS.minInstances}
            </div>
            <div className="mt-1 text-xs text-slate-500">Enforced at every hour (00:00–23:00)</div>
          </div>
          <div className="rounded-xl bg-slate-50 dark:bg-navy-950/70 p-4 border border-slate-200 dark:border-slate-800">
            <div className="text-xs text-slate-500 uppercase font-semibold">Scale-Up Delay</div>
            <div className="mt-1 text-2xl font-bold text-blue-600 dark:text-blue-400">
              {SYSTEM_PARAMETERS.scaleUpDelayHours} Hour
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Newly requested instances serve traffic starting the next hour
            </div>
          </div>
        </div>
        <div className="rounded-xl bg-navy-950 text-blue-200 p-4 font-mono text-xs sm:text-sm overflow-x-auto">
          Instances required in hour h = MAX(1, CEILING(requests_per_second / (instance_capacity ×
          0.70)))
        </div>
      </section>

      {/* Service Model Rules */}
      <section className="cw-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-blue-600 dark:text-blue-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Service Model Decision Rules (Evaluated in Strict Priority Order)
          </h3>
        </div>
        <div className="space-y-3">
          {SERVICE_MODEL_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-blue-600 px-2 py-0.5 text-xs font-bold text-white">
                    Priority {rule.priority} · {rule.id}
                  </span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {rule.title}
                  </span>
                </div>
                <span className="rounded-lg bg-emerald-50 dark:bg-emerald-950 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                  → {rule.outcome}
                </span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                Condition: {rule.condition}
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {rule.rationale}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Deployment Model Rules */}
      <section className="cw-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Deployment Model Decision Rules (Evaluated in Strict Priority Order)
          </h3>
        </div>
        <div className="space-y-3">
          {DEPLOYMENT_MODEL_RULES.map((rule) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 dark:border-slate-800 p-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded-md bg-indigo-600 px-2 py-0.5 text-xs font-bold text-white">
                    Priority {rule.priority} · {rule.id}
                  </span>
                  <span className="font-bold text-sm text-slate-900 dark:text-white">
                    {rule.title}
                  </span>
                </div>
                <span className="rounded-lg bg-indigo-50 dark:bg-indigo-950 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
                  → {rule.outcome}
                </span>
              </div>
              <div className="mt-2 font-mono text-xs text-slate-500 dark:text-slate-400">
                Condition: {rule.condition}
              </div>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                {rule.rationale}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Official ABES Cloud Rate Card */}
      <section className="cw-card p-6 overflow-x-auto">
        <div className="flex items-center gap-2 mb-4">
          <IndianRupee className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            ABES Cloud Rate Card (Fictional Simulated Prices · 30-Day Month = 720 Hours)
          </h3>
        </div>
        <table className="w-full text-left text-sm min-w-[600px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
              <th className="pb-2.5">Option</th>
              <th className="pb-2.5">Price</th>
              <th className="pb-2.5">Capacity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            <tr>
              <td className="py-2.5 font-medium">{ABES_RATE_CARD.iaas.small.label}</td>
              <td className="py-2.5 font-mono">₹{ABES_RATE_CARD.iaas.small.hourlyRateInr}/hour</td>
              <td className="py-2.5">{ABES_RATE_CARD.iaas.small.capacityRps} req/s</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">{ABES_RATE_CARD.iaas.medium.label}</td>
              <td className="py-2.5 font-mono">₹{ABES_RATE_CARD.iaas.medium.hourlyRateInr}/hour</td>
              <td className="py-2.5">{ABES_RATE_CARD.iaas.medium.capacityRps} req/s</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">{ABES_RATE_CARD.iaas.large.label}</td>
              <td className="py-2.5 font-mono">₹{ABES_RATE_CARD.iaas.large.hourlyRateInr}/hour</td>
              <td className="py-2.5">{ABES_RATE_CARD.iaas.large.capacityRps} req/s</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">Reserved IaaS (any size)</td>
              <td className="py-2.5 font-mono">40% off, charged for all 720 hours/month</td>
              <td className="py-2.5">Same as On-Demand</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">{ABES_RATE_CARD.paas.label}</td>
              <td className="py-2.5 font-mono">₹{ABES_RATE_CARD.paas.hourlyRateInr}/hour</td>
              <td className="py-2.5">{ABES_RATE_CARD.paas.capacityRps} req/s</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">{ABES_RATE_CARD.saas.label}</td>
              <td className="py-2.5 font-mono">
                ₹{ABES_RATE_CARD.saas.monthlyRatePerUserInr}/user/month
              </td>
              <td className="py-2.5">Unlimited</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">{ABES_RATE_CARD.onPremise.label}</td>
              <td className="py-2.5 font-mono">
                ₹2,40,000 upfront over 36 months + ₹3,000/month upkeep
              </td>
              <td className="py-2.5">{ABES_RATE_CARD.onPremise.capacityRps} req/s</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">Storage</td>
              <td className="py-2.5 font-mono">₹{ABES_RATE_CARD.storagePerGbMonthInr}/GB-month</td>
              <td className="py-2.5">—</td>
            </tr>
            <tr>
              <td className="py-2.5 font-medium">Data transfer out</td>
              <td className="py-2.5 font-mono">₹{ABES_RATE_CARD.dataTransferOutPerGbInr}/GB</td>
              <td className="py-2.5">—</td>
            </tr>
          </tbody>
        </table>
      </section>
    </div>
  );
}
