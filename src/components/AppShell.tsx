'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cloud,
  Compass,
  Database,
  Info,
  LayoutDashboard,
  Menu,
  Moon,
  Sliders,
  Sun,
  X,
} from 'lucide-react';
import { useWorkload } from '@/context/WorkloadContext';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/estimator', label: 'Workload Estimator', icon: Sliders },
  { href: '/recommendation', label: 'Cloud Recommendation', icon: Compass },
  { href: '/cost-comparison', label: 'Cost Comparison', icon: BarChart3 },
  { href: '/simulator', label: 'Elasticity Simulator', icon: Activity },
  { href: '/scenarios', label: 'Saved Scenarios', icon: Database },
  { href: '/how-we-decide', label: 'How We Decide', icon: BookOpen },
  { href: '/about', label: 'About & API Docs', icon: Info },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { workload, estimate, theme, toggleTheme } = useWorkload();
  const [mobileOpen, setMobileOpen] = useState(false);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/scenarios' && pathname.startsWith('/scenario/')) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-navy-950">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-68 xl:w-72 lg:flex-col lg:fixed lg:inset-y-0 bg-gradient-to-b from-navy-950 via-navy-900 to-navy-950 text-slate-100 border-r border-slate-800/80 z-30">
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-800/80">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 shadow-lg shadow-blue-600/30">
            <Cloud className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-lg font-bold tracking-tight text-white">CloudWise</div>
            <div className="text-[11px] font-medium text-blue-300/90">
              Service Model &amp; Cost Advisor
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                  active
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/25'
                    : 'text-slate-300 hover:bg-white/10 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80">
          <div className="rounded-xl bg-white/5 p-3.5 border border-white/10">
            <div className="text-[11px] uppercase tracking-wider text-blue-300 font-semibold">
              Active Workload
            </div>
            <div className="mt-1 text-sm font-semibold text-white truncate" title={workload.name}>
              {workload.name}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-xs text-slate-300">
              <span>{estimate.recommendation.serviceModel}</span>
              <span className="text-blue-300 font-medium">
                {estimate.recommendation.deploymentModel}
              </span>
            </div>
          </div>
          <div className="mt-3 text-[11px] text-slate-400 text-center">
            ABES Cloud Hackathon 2026 · Problem 2
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-navy-950 text-slate-100 flex flex-col h-full shadow-2xl">
            <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600">
                  <Cloud className="h-5 w-5 text-white" />
                </div>
                <span className="text-lg font-bold text-white">CloudWise</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                      active
                        ? 'bg-blue-600 text-white'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-68 xl:pl-72">
        <header className="sticky top-0 z-20 flex items-center justify-between gap-4 border-b border-slate-200/80 bg-white/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-3.5 dark:border-slate-800/80 dark:bg-navy-950/85">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-xl p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-navy-800"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                ABES Cloud Rate Card (Simulated · 720 hrs/mo · 70% Target)
              </p>
              <h1 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-white truncate">
                {workload.name}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/estimator"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-xl bg-blue-600/10 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-600/20 dark:bg-blue-500/20 dark:text-blue-300 transition"
            >
              <Sliders className="h-3.5 w-3.5" />
              Edit Workload
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-navy-900 dark:text-slate-200 dark:hover:bg-navy-800 transition"
              aria-label="Toggle Light/Dark Mode"
              title={`Switch to ${theme === 'light' ? 'Dark' : 'Light'} Mode`}
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  );
}
