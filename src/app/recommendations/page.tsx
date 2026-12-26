'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Circle,
  Cloud,
  Info,
  Layers,
  Shield,
  Sparkles,
} from 'lucide-react';
import { useWorkload } from '@/components/WorkloadContext';
import {
  DeploymentModelBadge,
  SectionHeader,
  ServiceModelBadge,
} from '@/components/Badges';
import { formatINR } from '@/lib/format';

export default function RecommendationsPage() {
  const { workload, estimate, updateWorkload } = useWorkload();
  const { recommendation, cheapestOption } = estimate;

  const serviceRules = recommendation.evaluatedRules.filter(
    (r) => r.category === 'service'
  );
  const deploymentRules = recommendation.evaluatedRules.filter(
    (r) => r.category === 'deployment'
  );

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 2 · Rule-Based Advisory"
        title="Cloud Recommendations"
        description="Exactly one Service Model and one Deployment Model selected using transparent, deterministic priority rules evaluated directly from your workload inputs."
        actions={
          <>
            <Link
              href="/how-we-decide"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <BookOpen className="h-3.5 w-3.5" />
              All Decision Rules
            </Link>
            <Link
              href="/cost-comparison"
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
            >
              Compare Costs
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </>
        }
      />

      {/* Primary Recommendation Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1124] via-[#172554] to-[#2563eb] p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-sky-100">
              <Layers className="h-3.5 w-3.5" />
              Recommended Service Model
            </span>
            <span className="font-mono text-xs text-sky-200">
              Rule {recommendation.winningServiceRuleId}
            </span>
          </div>
          <div className="mt-4 text-4xl font-extrabold tracking-tight">
            {recommendation.serviceModel}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-blue-100">
            {recommendation.serviceRationale}
          </p>
        </div>

        <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0b1124] via-[#2e1065] to-[#7c3aed] p-6 text-white shadow-lg">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-purple-100">
              <Cloud className="h-3.5 w-3.5" />
              Recommended Deployment Model
            </span>
            <span className="font-mono text-xs text-purple-200">
              Rule {recommendation.winningDeploymentRuleId}
            </span>
          </div>
          <div className="mt-4 text-4xl font-extrabold tracking-tight">
            {recommendation.deploymentModel}
          </div>
          <p className="mt-3 text-sm leading-relaxed text-purple-100">
            {recommendation.deploymentRationale}
          </p>
        </div>
      </section>

      {/* What-If Quick Toggles */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Sparkles className="h-4 w-4 text-indigo-600" />
              Interactive What-If Sensitivity Test
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              Flip your constraints below to watch the rule engine re-evaluate in
              real time.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                updateWorkload({ needsOsControl: !workload.needsOsControl })
              }
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                workload.needsOsControl
                  ? 'border-blue-500 bg-blue-50 text-blue-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              OS Control: {workload.needsOsControl ? 'YES' : 'NO'}
            </button>
            <button
              type="button"
              onClick={() =>
                updateWorkload({ keepDataOnCampus: !workload.keepDataOnCampus })
              }
              className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
                workload.keepDataOnCampus
                  ? 'border-purple-500 bg-purple-50 text-purple-700'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              On-Campus Only: {workload.keepDataOnCampus ? 'YES' : 'NO'}
            </button>
          </div>
        </div>
      </section>

      {/* Key Factors & Trade-offs */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Info className="h-4 w-4 text-blue-600" />
            Key Workload Drivers
          </div>
          <ul className="mt-3 space-y-2.5">
            {recommendation.keyFactors.map((factor, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm text-slate-700"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{factor}</span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl bg-slate-50 p-3 text-xs text-slate-600">
            <strong>Lowest-cost rate-card option:</strong>{' '}
            {cheapestOption.label} at{' '}
            <strong className="text-emerald-700">
              {formatINR(cheapestOption.totalCost)}/month
            </strong>
            . Note: Recommendation weighs compliance, control, and operations
            alongside pure price.
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            Architecture Trade-Offs to Keep in Mind
          </div>
          <ul className="mt-3 space-y-2.5">
            {recommendation.tradeOffs.map((t, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2.5 text-sm text-slate-700"
              >
                <Shield className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                <span>{t}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Complete Rule Trace */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Service Model Rule Evaluation
            </h2>
            <ServiceModelBadge model={recommendation.serviceModel} />
          </div>
          <div className="space-y-3">
            {serviceRules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-xl border p-4 transition ${
                  rule.selected
                    ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-200'
                    : rule.matched
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200/80 bg-slate-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {rule.selected ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <span className="font-mono text-xs font-bold text-slate-500">
                      {rule.id}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {rule.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      rule.selected
                        ? 'bg-blue-600 text-white'
                        : rule.matched
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {rule.selected
                      ? `SELECTED → ${rule.outcome}`
                      : rule.matched
                      ? `MATCHED → ${rule.outcome}`
                      : 'SKIPPED'}
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-[11px] text-slate-500">
                  IF {rule.condition}
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  {rule.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-base font-bold text-slate-900">
              Deployment Model Rule Evaluation
            </h2>
            <DeploymentModelBadge model={recommendation.deploymentModel} />
          </div>
          <div className="space-y-3">
            {deploymentRules.map((rule) => (
              <div
                key={rule.id}
                className={`rounded-xl border p-4 transition ${
                  rule.selected
                    ? 'border-purple-500 bg-purple-50/70 ring-1 ring-purple-200'
                    : rule.matched
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-slate-200/80 bg-slate-50/40'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {rule.selected ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-purple-600" />
                    ) : (
                      <Circle className="h-4 w-4 shrink-0 text-slate-300" />
                    )}
                    <span className="font-mono text-xs font-bold text-slate-500">
                      {rule.id}
                    </span>
                    <span className="text-sm font-semibold text-slate-900">
                      {rule.title}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      rule.selected
                        ? 'bg-purple-600 text-white'
                        : rule.matched
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {rule.selected
                      ? `SELECTED → ${rule.outcome}`
                      : rule.matched
                      ? `MATCHED → ${rule.outcome}`
                      : 'SKIPPED'}
                  </span>
                </div>
                <div className="mt-1.5 font-mono text-[11px] text-slate-500">
                  IF {rule.condition}
                </div>
                <p className="mt-1.5 text-xs text-slate-600">
                  {rule.explanation}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
