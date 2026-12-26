'use client';

import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Info,
  Printer,
  Sliders,
  TrendingUp,
} from 'lucide-react';
import { useWorkload } from '@/components/WorkloadContext';
import { SectionHeader } from '@/components/Badges';
import { CostBreakdownChart } from '@/components/charts/CostBreakdownChart';
import { MixedOptimizationChart } from '@/components/charts/MixedOptimizationChart';
import { BreakEvenChart } from '@/components/charts/BreakEvenChart';
import { RATE_CARD, RATE_CARD_TABLE_ROWS } from '@/lib/config';
import { formatINR } from '@/lib/format';
import type { IaaSTier } from '@/lib/types';

export default function CostComparisonPage() {
  const { workload, estimate, updateWorkload } = useWorkload();
  const [useFixedPeak, setUseFixedPeak] = useState(false);

  const { costs, mixedOptimization, breakEven, assumptions } = estimate;

  const displayedCosts = [...costs].sort((a, b) => {
    const av = useFixedPeak ? a.fixedPeakTotalCost : a.totalCost;
    const bv = useFixedPeak ? b.fixedPeakTotalCost : b.totalCost;
    return av - bv;
  });
  const cheapestKey = displayedCosts[0]?.key;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 3 · ABES Cloud Rate Card (720 hrs / month)"
        title="Monthly Cost Comparison"
        description="Transparent 30-day cost breakdown across all five infrastructure models with separated compute, storage (₹2/GB/mo), and data-transfer (₹5/GB) costs."
        actions={
          <>
            <div className="no-print inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-xs">
              <button
                type="button"
                onClick={() => setUseFixedPeak(false)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  !useFixedPeak
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Elastic (Actual)
              </button>
              <button
                type="button"
                onClick={() => setUseFixedPeak(true)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  useFixedPeak
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Fixed Peak
              </button>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </>
        }
      />

      {/* IaaS Tier Quick Selector */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-semibold text-slate-700">
          <Sliders className="h-4 w-4 text-indigo-600" />
          Compare using IaaS Tier:
        </div>
        <div className="flex flex-wrap gap-2">
          {Object.values(RATE_CARD.IAAS_TIERS).map((tier) => (
            <button
              key={tier.id}
              type="button"
              onClick={() => updateWorkload({ iaasTier: tier.id as IaaSTier })}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                workload.iaasTier === tier.id
                  ? 'border-indigo-600 bg-indigo-600 text-white'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {tier.label} (₹{tier.pricePerHour}/hr · {tier.capacityRps} req/s)
            </button>
          ))}
        </div>
      </div>

      {/* Stacked Bar Chart */}
      <section className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <BarChart3 className="h-4 w-4 text-indigo-600" />
              Cost Composition by Option (
              {useFixedPeak ? 'Fixed Peak Sizing' : 'Elastic Scaling'})
            </h2>
            <p className="text-xs text-slate-500">
              {workload.storageGb} GB storage ({formatINR(workload.storageGb * 2)}) +{' '}
              {workload.dataTransferOutGb} GB egress (
              {formatINR(workload.dataTransferOutGb * 5)}) per month
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-200">
            <Award className="h-3.5 w-3.5" />
            Lowest: {displayedCosts[0]?.label} (
            {formatINR(
              useFixedPeak
                ? displayedCosts[0]?.fixedPeakTotalCost
                : displayedCosts[0]?.totalCost
            )}
            )
          </span>
        </div>
        <CostBreakdownChart costs={costs} useFixedPeak={useFixedPeak} height={320} />
      </section>

      {/* Detailed 5-Option Table */}
      <section className="print-card print-break-inside-avoid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <h2 className="text-base font-bold text-slate-900">
            30-Day Monthly Cost Breakdown (All 5 Options)
          </h2>
          <p className="text-xs text-slate-500">
            Sorted from lowest to highest total cost. All amounts in INR (₹).
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-5 py-3">Option</th>
                <th className="px-4 py-3">Rate / Capacity</th>
                <th className="px-4 py-3 text-right">Compute</th>
                <th className="px-4 py-3 text-right">Storage</th>
                <th className="px-4 py-3 text-right">Data Transfer</th>
                <th className="px-5 py-3 text-right">Total / Month</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {displayedCosts.map((item) => {
                const isBest = item.key === cheapestKey;
                const compute = useFixedPeak
                  ? item.fixedPeakComputeCost
                  : item.computeCost;
                const total = useFixedPeak
                  ? item.fixedPeakTotalCost
                  : item.totalCost;
                return (
                  <tr
                    key={item.key}
                    className={
                      isBest ? 'bg-emerald-50/50' : 'hover:bg-slate-50/70'
                    }
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {item.label}
                        </span>
                        {isBest && (
                          <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            BEST
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-500">
                        {item.subtitle}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-600">
                      <div className="font-medium text-slate-800">
                        {item.unitPriceDescription}
                      </div>
                      <div className="text-slate-500">
                        {item.capacityDescription}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-slate-900 tabular-nums">
                      {formatINR(compute, 2)}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-700 tabular-nums">
                      {formatINR(item.storageCost, 2)}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-700 tabular-nums">
                      {formatINR(item.dataTransferCost, 2)}
                    </td>
                    <td className="px-5 py-4 text-right font-extrabold text-slate-900 tabular-nums">
                      {formatINR(total, 2)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* BONUS 1: Mixed Reserved + On-Demand IaaS Optimization */}
      <section className="print-card print-break-inside-avoid rounded-2xl border border-indigo-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-purple-700">
              Bonus Optimization
            </span>
            <h2 className="mt-1.5 text-base font-bold text-slate-900">
              Mixed Reserved + On-Demand IaaS Optimizer
            </h2>
            <p className="text-xs text-slate-500">
              Sweeps every reserved count from 0 to peak (
              {mixedOptimization.peakInstances} VMs) to find the exact global
              minimum monthly compute cost.
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-right ring-1 ring-inset ring-emerald-200">
            <div className="text-[11px] font-semibold text-emerald-700">
              Optimal Split ({RATE_CARD.IAAS_TIERS[mixedOptimization.tier].label})
            </div>
            <div className="text-base font-extrabold text-emerald-900">
              {mixedOptimization.optimalReservedCount} Reserved + burst
            </div>
            <div className="text-[11px] text-emerald-700">
              {formatINR(mixedOptimization.optimalOption.totalMonthlyCost)}/mo
              total
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
            <div className="text-slate-500">100% On-Demand Compute</div>
            <div className="mt-1 text-lg font-bold text-slate-900">
              {formatINR(mixedOptimization.allOnDemandComputeCost)}
            </div>
            <div className="text-emerald-700">
              Mixed saves {formatINR(mixedOptimization.savingsVsAllOnDemand)}/mo
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3.5 text-xs">
            <div className="text-slate-500">100% Reserved Compute</div>
            <div className="mt-1 text-lg font-bold text-slate-900">
              {formatINR(mixedOptimization.allReservedComputeCost)}
            </div>
            <div className="text-emerald-700">
              Mixed saves {formatINR(mixedOptimization.savingsVsAllReserved)}/mo
            </div>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3.5 text-xs ring-1 ring-inset ring-emerald-200">
            <div className="font-semibold text-emerald-700">
              Optimal Mixed Compute
            </div>
            <div className="mt-1 text-lg font-extrabold text-emerald-900">
              {formatINR(mixedOptimization.optimalOption.totalComputeCost)}
            </div>
            <div className="text-emerald-700">
              {mixedOptimization.savingsVsBestSinglePct > 0
                ? `${mixedOptimization.savingsVsBestSinglePct}% below best single mode`
                : 'Matches lowest single mode'}
            </div>
          </div>
        </div>

        <div className="mt-4">
          <MixedOptimizationChart mixed={mixedOptimization} height={260} />
        </div>
      </section>

      {/* BONUS 2: Break-Even Chart */}
      <section className="print-card print-break-inside-avoid rounded-2xl border border-blue-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-700">
              Bonus Analysis
            </span>
            <h2 className="mt-1.5 flex items-center gap-2 text-base font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-blue-600" />
              On-Premise vs Cloud Break-Even Analysis (48 Months)
            </h2>
            <p className="text-xs text-slate-500">
              Cumulative cash flow: upfront hardware CapEx (
              {formatINR(breakEven.onPremUpfrontCapex)}) + recurring OpEx/storage/egress (
              {formatINR(breakEven.onPremRecurringMonthly)}/mo).
            </p>
          </div>
          <div className="rounded-xl bg-slate-900 px-4 py-2.5 text-right text-white">
            <div className="text-[11px] text-slate-300">
              Break-even vs {breakEven.bestCloudOptionLabel}
            </div>
            <div className="text-base font-extrabold text-emerald-300">
              {breakEven.breakEvenMonthBestCloud
                ? `Month ${breakEven.breakEvenMonthBestCloud}`
                : 'Never in 48 months'}
            </div>
          </div>
        </div>

        <BreakEvenChart breakEven={breakEven} height={310} />

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">vs On-demand IaaS</div>
            <div className="mt-0.5 font-bold text-slate-900">
              {breakEven.breakEvenMonthOnDemandIaas
                ? `Month ${breakEven.breakEvenMonthOnDemandIaas}`
                : '> 48 months'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">vs Reserved IaaS</div>
            <div className="mt-0.5 font-bold text-slate-900">
              {breakEven.breakEvenMonthReservedIaas
                ? `Month ${breakEven.breakEvenMonthReservedIaas}`
                : '> 48 months'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">vs PaaS</div>
            <div className="mt-0.5 font-bold text-slate-900">
              {breakEven.breakEvenMonthPaas
                ? `Month ${breakEven.breakEvenMonthPaas}`
                : '> 48 months'}
            </div>
          </div>
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-slate-500">vs SaaS</div>
            <div className="mt-0.5 font-bold text-slate-900">
              {breakEven.breakEvenMonthSaas
                ? `Month ${breakEven.breakEvenMonthSaas}`
                : '> 48 months'}
            </div>
          </div>
        </div>
      </section>

      {/* Official Rate Card Reference & Assumptions */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="print-card print-break-inside-avoid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="border-b border-slate-200 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">
              ABES Cloud Rate Card (Official Fictional Prices)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Option</th>
                  <th className="px-4 py-2.5">Price</th>
                  <th className="px-4 py-2.5">Capacity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RATE_CARD_TABLE_ROWS.map((row) => (
                  <tr key={row.option}>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">
                      {row.option}
                    </td>
                    <td className="px-4 py-2.5 text-slate-700">{row.price}</td>
                    <td className="px-4 py-2.5 text-slate-500">
                      {row.capacity}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Info className="h-4 w-4 text-indigo-600" />
            Calculation Assumptions (Transparent)
          </h2>
          <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-600">
            {assumptions.map((line, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-indigo-500" />
                <span>{line}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
