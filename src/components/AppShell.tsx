'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cloud,
  FolderKanban,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Menu,
  Save,
  SlidersHorizontal,
  Sparkles,
  X,
} from 'lucide-react';
import { useWorkload } from './WorkloadContext';
import { SaveScenarioModal } from './SaveScenarioModal';
import { formatINR } from '@/lib/format';

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/workload', label: 'Workload Config', icon: SlidersHorizontal },
  { href: '/recommendations', label: 'Recommendations', icon: Sparkles },
  { href: '/cost-comparison', label: 'Cost Comparison', icon: BarChart3 },
  { href: '/elasticity', label: 'Elasticity Simulator', icon: Activity },
  { href: '/scenarios', label: 'Saved Scenarios', icon: FolderKanban },
  { href: '/compare', label: 'Scenario Comparison', icon: GitCompareArrows },
  { href: '/how-we-decide', label: 'How We Decide', icon: BookOpen },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [saveOpen, setSaveOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const { workload, estimate } = useWorkload();

  if (pathname === '/login') {
    return <>{children}</>;
  }

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } finally {
      window.location.assign('/login');
    }
  };

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    if (href === '/scenarios' && pathname.startsWith('/scenario/')) return true;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#070b18] via-[#0b1124] to-[#111834] text-slate-200">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link
          href="/"
          className="flex items-center gap-3"
          onClick={() => setMobileOpen(false)}
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-500 to-purple-600 shadow-lg shadow-indigo-900/50">
            <Cloud className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">
              CloudWise
            </div>
            <div className="text-[11px] font-medium text-indigo-300/90">
              ABES Hackathon 2026
            </div>
          </div>
        </Link>
        <button
          type="button"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        <div className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-widest text-slate-400/80">
          Platform
        </div>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`group flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                active
                  ? 'bg-gradient-to-r from-blue-600/90 via-indigo-600/90 to-purple-600/80 text-white shadow-md shadow-indigo-950/60'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 ${
                  active
                    ? 'text-white'
                    : 'text-slate-400 group-hover:text-indigo-300'
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Active workload summary card in sidebar */}
      <div className="border-t border-white/10 p-4">
        <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-indigo-300">
            Active Workload
          </div>
          <div className="mt-1 truncate text-sm font-semibold text-white">
            {workload.name || workload.applicationType}
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-slate-300">
            <span>Recommended</span>
            <span className="font-semibold text-indigo-300">
              {estimate.recommendation.serviceModel} ·{' '}
              {estimate.recommendation.deploymentModel}
            </span>
          </div>
          <div className="mt-1 flex items-center justify-between text-xs text-slate-300">
            <span>Lowest / mo</span>
            <span className="font-semibold text-emerald-300">
              {formatINR(estimate.cheapestOption.totalCost)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setSaveOpen(true)}
            className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-500/20 px-3 py-2 text-xs font-semibold text-indigo-200 ring-1 ring-inset ring-indigo-400/30 transition hover:bg-indigo-500/30 hover:text-white"
          >
            <Save className="h-3.5 w-3.5" />
            Save Scenario
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f4f6fb]">
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-40 hidden w-64 lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="print-full flex min-h-screen flex-col lg:pl-64">
        {/* Top bar */}
        <header className="no-print sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="truncate text-sm font-semibold text-slate-900">
                  {workload.name || workload.applicationType}
                </span>
                <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700 ring-1 ring-inset ring-indigo-200 sm:inline-flex">
                  {workload.applicationType}
                </span>
              </div>
              <div className="hidden text-xs text-slate-500 sm:block">
                Peak {estimate.stats.peakRps} req/s · {workload.users.toLocaleString('en-IN')} users ·{' '}
                {workload.storageGb} GB storage · {workload.dataTransferOutGb} GB egress
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 md:flex">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Problem 2 · Rate Card</span>
            </div>
            <Link
              href="/workload"
              className="hidden rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 sm:inline-flex"
            >
              Edit Workload
            </Link>
            <button
              type="button"
              onClick={() => setSaveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-blue-700 hover:to-indigo-700"
            >
              <Save className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Save Scenario</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-60"
              aria-label="Log out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">
                {loggingOut ? 'Logging out...' : 'Logout'}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="no-print border-t border-slate-200/70 bg-white/60 px-4 py-4 text-center text-xs text-slate-500 sm:px-6 lg:px-8">
          CloudWise · Smart Cloud Service Recommendation &amp; Cost Optimization · ABES Cloud Hackathon 2026 (Problem 2) · Zero external AI APIs
        </footer>
      </div>

      <SaveScenarioModal open={saveOpen} onClose={() => setSaveOpen(false)} />
    </div>
  );
}
