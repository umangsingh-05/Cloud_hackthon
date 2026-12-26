'use client';

import React from 'react';
import Link from 'next/link';
import {
  Activity,
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Cpu,
  IndianRupee,
  Layers,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useWorkload } from '@/components/WorkloadContext';
import { MetricCard } from '@/components/MetricCard';
import {
  DeploymentModelBadge,
  ServiceModelBadge,
} from '@/components/Badges';
import { TrafficChart } from '@/components/charts/TrafficChart';
import { CostBreakdownChart } from '@/components/charts/CostBreakdownChart';
import { WORKLOAD_TEMPLATES } from '@/lib/templates';
import { formatINR, formatPercent } from '@/lib/format';

export default function DashboardPage() {
  const { workload, estimate, activeTemplateId, applyTemplate } = useWorkload();
  const { recommendation, cheapestOption, elasticity, stats, costs } = estimate;

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#070b18] via-[#131d47] to-[#3b1d7a] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-blue-500/20 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-64 w-64 rounded-full bg-purple-500/25 blur-3xl" />

        <div className="relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold text-indigo-100 backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              ABES Cloud Hackathon 2026 · Problem 2
            </div>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Smart Cloud Architecture &amp;{' '}
              <span className="bg-gradient-to-r from-sky-300 via-indigo-200 to-purple-300 bg-clip-text text-transparent">
                Cost Optimization
              </span>
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-slate-200/90 sm:text-base">
              Model your 24-hour traffic curve, get transparent rule-based
              service &amp; deployment recommendations, compare all five ABES
              Cloud Rate Card options, and simulate elastic scaling with
              real-world 1-hour scale-up delays.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/workload"
                className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-slate-900 shadow-lg transition hover:bg-indigo-50"
              >
                <SlidersHorizontal className="h-4 w-4 text-indigo-600" />
                Configure Workload
              </Link>
              <Link
                href="/cost-comparison"
                className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
              >
                <BarChart3 className="h-4 w-4" />
                Compare Costs
              </Link>
              <Link
                href="/how-we-decide"
                className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2.5 text-sm font-medium text-indigo-100 transition hover:bg-white/10"
              >
                <BookOpen className="h-4 w-4" />
                How We Decide
              </Link>
            </div>
          </div>

          {/* Live recommendation summary card */}
          <div className="w-full shrink-0 rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-md lg:w-80">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-widest text-indigo-200">
                Active Recommendation
              </span>
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="rounded-lg bg-blue-500/30 px-3 py-1 text-lg font-bold text-white ring-1 ring-inset ring-blue-300/40">
                {recommendation.serviceModel}
              </span>
              <span className="text-slate-300">+</span>
              <span className="rounded-lg bg-purple-500/30 px-3 py-1 text-lg font-bold text-white ring-1 ring-inset ring-purple-300/40">
                {recommendation.deploymentModel}
              </span>
            </div>
            <div className="mt-4 space-y-2 border-t border-white/15 pt-3 text-xs text-slate-200">
              <div className="flex justify-between">
                <span className="text-indigo-200">Lowest Monthly Cost</span>
                <span className="font-bold text-emerald-300">
                  {formatINR(cheapestOption.totalCost)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-indigo-200">Cheapest Option</span>
                <span className="font-semibold text-white">
                  {cheapestOption.label}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-indigo-200">Scaling Savings</span>
                <span className="font-semibold text-sky-300">
                  {formatINR(elasticity.moneySavedMonthly)}/mo
                </span>
              </div>
            </div>
            <Link
              href="/recommendations"
              className="mt-4 flex items-center justify-center gap-1.5 rounded-lg bg-white/15 px-3 py-2 text-xs font-semibold text-white transition hover:bg-white/25"
            >
              Inspect Rule Trace
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* KPI Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Lowest Monthly Cost"
          value={formatINR(cheapestOption.totalCost)}
          badge={cheapestOption.label}
          subtitle="30 days / 720 hours"
          icon={IndianRupee}
          accent="emerald"
        />
        <MetricCard
          title="Recommended Architecture"
          value={`${recommendation.serviceModel} · ${recommendation.deploymentModel}`}
          badge={`${recommendation.winningServiceRuleId} / ${recommendation.winningDeploymentRuleId}`}
          subtitle="Deterministic rules"
          icon={Layers}
          accent="indigo"
        />
        <MetricCard
          title="Elastic Scaling Savings"
          value={formatINR(elasticity.moneySavedMonthly)}
          badge={`${formatPercent(elasticity.savingsPct)} saved`}
          subtitle={`Waste vs peak: ${formatPercent(elasticity.overProvisioningWastePct)}`}
          icon={TrendingDown}
          accent="blue"
        />
        <MetricCard
          title="SLA Breach Hours"
          value={`${elasticity.slaBreachCount} / 24h`}
          badge={
            elasticity.slaBreachCount > 0 ? '1h scale-up lag' : 'Zero breaches'
          }
          subtitle={`Peak ${stats.peakRps} req/s at ${String(stats.peakHour).padStart(2, '0')}:00`}
          icon={elasticity.slaBreachCount > 0 ? ShieldAlert : Zap}
          accent={elasticity.slaBreachCount > 0 ? 'rose' : 'emerald'}
        />
      </section>

      {/* Quick Templates */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Startup Workload Templates
            </h2>
            <p className="text-xs text-slate-500">
              Switch presets instantly to preview different traffic shapes,
              recommendations, and rate-card costs.
            </p>
          </div>
          <Link
            href="/workload"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
          >
            Customize values
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {WORKLOAD_TEMPLATES.map((tpl) => {
            const isSelected = activeTemplateId === tpl.id;
            const peak = Math.max(...tpl.workload.hourlyTraffic);
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className={`group rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100'
                    : 'border-slate-200 bg-white hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className={`h-2.5 w-8 rounded-full bg-gradient-to-r ${tpl.color}`}
                  />
                  {isSelected && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      ACTIVE
                    </span>
                  )}
                </div>
                <div className="mt-3 text-sm font-bold text-slate-900">
                  {tpl.name}
                </div>
                <p className="mt-1 line-clamp-2 text-xs text-slate-500">
                  {tpl.tagline}
                </p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5">
                    {tpl.workload.users.toLocaleString('en-IN')} users
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5">
                    {peak} req/s peak
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Preview Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                24-Hour Traffic Profile
              </h2>
              <p className="text-xs text-slate-500">
                Avg {stats.avgRps} req/s · Peak {stats.peakRps} req/s (
                {stats.peakToAvgRatio}× ratio)
              </p>
            </div>
            <Link
              href="/elasticity"
              className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Activity className="h-3.5 w-3.5" />
              Simulate
            </Link>
          </div>
          <TrafficChart hourlyTraffic={workload.hourlyTraffic} height={260} />
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                30-Day Monthly Cost Breakdown
              </h2>
              <p className="text-xs text-slate-500">
                Compute + Storage (₹2/GB) + Data Transfer (₹5/GB)
              </p>
            </div>
            <Link
              href="/cost-comparison"
              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
            >
              <Cpu className="h-3.5 w-3.5" />
              Details
            </Link>
          </div>
          <CostBreakdownChart costs={costs} height={260} />
        </div>
      </section>

      {/* Quick Platform Status & Navigation */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Link
          href="/recommendations"
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Decision Engine
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-indigo-600" />
          </div>
          <div className="mt-2 flex items-center gap-2">
            <ServiceModelBadge model={recommendation.serviceModel} />
            <DeploymentModelBadge model={recommendation.deploymentModel} />
          </div>
          <p className="mt-2 line-clamp-2 text-xs text-slate-600">
            {recommendation.serviceRationale}
          </p>
        </Link>

        <Link
          href="/scenarios"
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-600">
              Neon PostgreSQL
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-purple-600" />
          </div>
          <div className="mt-2 text-base font-bold text-slate-900">
            Saved Scenarios &amp; Share URLs
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Persist scenarios to PostgreSQL and share read-only{' '}
            <code className="rounded bg-slate-100 px-1 py-0.5 text-[11px]">
              /scenario/[id]
            </code>{' '}
            links.
          </p>
        </Link>

        <Link
          href="/compare"
          className="group rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-300 hover:shadow-md"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-600">
              Side-by-Side
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-1 group-hover:text-blue-600" />
          </div>
          <div className="mt-2 text-base font-bold text-slate-900">
            Compare Any Two Scenarios
          </div>
          <p className="mt-1 text-xs text-slate-600">
            Overlay 24-hour curves, compare recommendations, costs, and SLA
            breaches side by side.
          </p>
        </Link>
      </section>
    </div>
  );
}
