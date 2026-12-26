'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import {
  ArrowLeft,
  Check,
  Copy,
  Loader2,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { useWorkload } from '@/components/WorkloadContext';
import {
  DeploymentModelBadge,
  SectionHeader,
  ServiceModelBadge,
} from '@/components/Badges';
import { DatabaseNotice } from '@/components/DatabaseNotice';
import { TrafficChart } from '@/components/charts/TrafficChart';
import { CostBreakdownChart } from '@/components/charts/CostBreakdownChart';
import { ElasticityChart } from '@/components/charts/ElasticityChart';
import { BreakEvenChart } from '@/components/charts/BreakEvenChart';
import { formatDate, formatINR, formatPercent } from '@/lib/format';
import type { SavedScenarioRecord } from '@/lib/types';

export default function ScenarioDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { loadWorkloadFromScenario } = useWorkload();
  const [scenario, setScenario] = useState<SavedScenarioRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDbUnconfigured, setIsDbUnconfigured] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let active = true;
    async function fetchScenario() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/scenarios/${params.id}`, {
          cache: 'no-store',
        });
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          if (data?.code === 'DB_NOT_CONFIGURED') {
            setIsDbUnconfigured(true);
          }
          setError(data?.error || 'Could not load scenario.');
          return;
        }
        setScenario(data.scenario);
      } catch {
        if (active) setError('Network error loading scenario.');
      } finally {
        if (active) setLoading(false);
      }
    }
    if (params.id) fetchScenario();
    return () => {
      active = false;
    };
  }, [params.id]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleLoadIntoEditor = () => {
    if (!scenario) return;
    loadWorkloadFromScenario({
      name: scenario.name,
      description: scenario.description ?? undefined,
      applicationType: scenario.application_type,
      users: scenario.users,
      hourlyTraffic: scenario.hourly_traffic,
      storageGb: scenario.storage_gb,
      dataTransferOutGb: scenario.data_transfer_out_gb,
      needsOsControl: scenario.needs_os_control,
      keepDataOnCampus: scenario.keep_data_on_campus,
      iaasTier: scenario.iaas_tier,
    });
    router.push('/workload');
  };

  if (loading) {
    return (
      <div className="flex min-h-[300px] items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Loading saved scenario from PostgreSQL...
        </div>
      </div>
    );
  }

  if (isDbUnconfigured && error) {
    return <DatabaseNotice message={error} />;
  }

  if (error || !scenario) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center">
        <h2 className="text-lg font-bold text-slate-900">
          Scenario Unavailable
        </h2>
        <p className="mt-1 text-sm text-rose-600">
          {error || 'Scenario not found.'}
        </p>
        <Link
          href="/scenarios"
          className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Saved Scenarios
        </Link>
      </div>
    );
  }

  const est = scenario.calculation_result;

  return (
    <div className="space-y-6">
      <div className="no-print">
        <Link
          href="/scenarios"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-700"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          All Saved Scenarios
        </Link>
      </div>

      <SectionHeader
        eyebrow={`Saved Scenario · ${scenario.application_type}`}
        title={scenario.name}
        description={
          scenario.description ||
          `Saved on ${formatDate(scenario.created_at)} · Shareable ID: ${scenario.id}`
        }
        actions={
          <>
            <button
              type="button"
              onClick={handleCopy}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Link Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Share URL
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleLoadIntoEditor}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Load into Editor
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF Report
            </button>
          </>
        }
      />

      {/* Executive Summary */}
      <section className="print-card print-break-inside-avoid grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-400">
            Recommendation
          </div>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <ServiceModelBadge model={est.recommendation.serviceModel} />
            <DeploymentModelBadge model={est.recommendation.deploymentModel} />
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-400">
            Lowest Monthly Cost
          </div>
          <div className="mt-1 text-xl font-extrabold text-emerald-700">
            {formatINR(est.cheapestOption.totalCost)}
          </div>
          <div className="text-xs text-slate-500">
            {est.cheapestOption.label}
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-400">
            Elastic Savings
          </div>
          <div className="mt-1 text-xl font-extrabold text-indigo-700">
            {formatINR(est.elasticity.moneySavedMonthly)}
          </div>
          <div className="text-xs text-slate-500">
            {formatPercent(est.elasticity.overProvisioningWastePct)} waste avoided
          </div>
        </div>
        <div>
          <div className="text-[11px] font-semibold uppercase text-slate-400">
            SLA Breach Hours
          </div>
          <div className="mt-1 text-xl font-extrabold text-slate-900">
            {est.elasticity.slaBreachCount} / 24h
          </div>
          <div className="text-xs text-slate-500">
            Peak {est.stats.peakRps} req/s · {scenario.users.toLocaleString('en-IN')} users
          </div>
        </div>
      </section>

      {/* Rationales */}
      <section className="print-card print-break-inside-avoid grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-blue-600">
            Service Model Rationale ({est.recommendation.winningServiceRuleId})
          </div>
          <p className="mt-2 text-sm text-slate-700">
            {est.recommendation.serviceRationale}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <div className="text-xs font-bold uppercase text-purple-600">
            Deployment Rationale ({est.recommendation.winningDeploymentRuleId})
          </div>
          <p className="mt-2 text-sm text-slate-700">
            {est.recommendation.deploymentRationale}
          </p>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            24-Hour Traffic Curve
          </h3>
          <TrafficChart hourlyTraffic={scenario.hourly_traffic} height={240} />
        </div>
        <div className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h3 className="mb-3 text-sm font-bold text-slate-900">
            Monthly Cost Breakdown
          </h3>
          <CostBreakdownChart costs={est.costs} height={240} />
        </div>
      </section>

      {/* Table */}
      <section className="print-card print-break-inside-avoid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-3">
          <h3 className="text-sm font-bold text-slate-900">
            All 5 Monthly Cost Options (720 Hours)
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-5 py-2.5">Option</th>
                <th className="px-4 py-2.5 text-right">Compute</th>
                <th className="px-4 py-2.5 text-right">Storage</th>
                <th className="px-4 py-2.5 text-right">Data Transfer</th>
                <th className="px-5 py-2.5 text-right">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {est.costs.map((c) => (
                <tr
                  key={c.key}
                  className={
                    c.key === est.cheapestOption.key ? 'bg-emerald-50/50' : ''
                  }
                >
                  <td className="px-5 py-3 font-bold text-slate-900">
                    {c.label}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatINR(c.computeCost, 2)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatINR(c.storageCost, 2)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {formatINR(c.dataTransferCost, 2)}
                  </td>
                  <td className="px-5 py-3 text-right font-extrabold text-slate-900">
                    {formatINR(c.totalCost, 2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Elasticity + Break-even */}
      <section className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-bold text-slate-900">
          24-Hour Elasticity Simulation ({est.elasticity.engineLabel})
        </h3>
        <ElasticityChart simulation={est.elasticity} height={290} />
      </section>

      <section className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h3 className="mb-3 text-sm font-bold text-slate-900">
          On-Premise vs Cloud Break-Even (48 Months)
        </h3>
        <BreakEvenChart breakEven={est.breakEven} height={270} />
      </section>
    </div>
  );
}
