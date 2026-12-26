'use client';

import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  IndianRupee,
  Printer,
  TrendingDown,
  Zap,
} from 'lucide-react';
import { useWorkload } from '@/components/WorkloadContext';
import { MetricCard } from '@/components/MetricCard';
import { SectionHeader } from '@/components/Badges';
import { ElasticityChart } from '@/components/charts/ElasticityChart';
import { RATE_CARD, SYSTEM_PARAMS } from '@/lib/config';
import { formatINR, formatPercent } from '@/lib/format';
import type { IaaSTier } from '@/lib/types';

type EngineChoice = 'iaas' | 'paas';

export default function ElasticityPage() {
  const { workload, estimate, updateWorkload } = useWorkload();
  const [engine, setEngine] = useState<EngineChoice>('iaas');

  const sim = engine === 'paas' ? estimate.paasElasticity : estimate.elasticity;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 4 · 24-Hour Scaling Simulation"
        title="Elasticity Simulator"
        description="Simulates all 24 hours with 70% target utilization, minimum 1 instance, and a realistic 1-hour scale-up delay to expose SLA breach hours and over-provisioning waste."
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </button>
        }
      />

      {/* Fixed System Parameters Banner + Engine Selector */}
      <section className="no-print flex flex-col gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-200">
            Target Utilization: {SYSTEM_PARAMS.TARGET_UTILIZATION * 100}%
          </span>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 ring-1 ring-inset ring-blue-200">
            Min Instances: {SYSTEM_PARAMS.MIN_INSTANCES}
          </span>
          <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
            Scale-Up Delay: {SYSTEM_PARAMS.SCALE_UP_DELAY_HOURS} hour
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEngine('iaas')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              engine === 'iaas'
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            {RATE_CARD.IAAS_TIERS[workload.iaasTier].label}
          </button>
          <button
            type="button"
            onClick={() => setEngine('paas')}
            className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
              engine === 'paas'
                ? 'border-indigo-600 bg-indigo-600 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
            }`}
          >
            PaaS (₹6/hr · 150 req/s)
          </button>
          {engine === 'iaas' && (
            <select
              aria-label="Select IaaS Tier"
              value={workload.iaasTier}
              onChange={(e) =>
                updateWorkload({ iaasTier: e.target.value as IaaSTier })
              }
              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
            >
              {Object.values(RATE_CARD.IAAS_TIERS).map((tier) => (
                <option key={tier.id} value={tier.id}>
                  {tier.label} (₹{tier.pricePerHour}/hr)
                </option>
              ))}
            </select>
          )}
        </div>
      </section>

      {/* Formula Strip */}
      <section className="rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50/90 to-purple-50/70 px-5 py-4 text-xs text-slate-800">
        <div className="font-semibold text-indigo-900">
          Scaling Formula ({sim.engineLabel})
        </div>
        <div className="mt-1 font-mono text-[12px] text-slate-800">
          Instances Needed = max(1, ceil(req/s ÷ ({sim.instanceCapacityRps} × 0.70))) = max(1, ceil(req/s ÷ {sim.effectiveCapacityRps}))
        </div>
        <div className="mt-1 text-[11px] text-slate-600">
          Rate: ₹{sim.hourlyRate}/instance/hour · Effective capacity per instance:{' '}
          {sim.effectiveCapacityRps} req/s @ 70% utilization · Scale-down is immediate, scale-up arrives after 1 hour.
        </div>
      </section>

      {/* KPI Metrics */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <MetricCard
          title="Over-Provisioning Waste"
          value={formatPercent(sim.overProvisioningWastePct)}
          subtitle={`Fixed peak: ${sim.fixedDailyInstanceHours} vs ideal: ${sim.elasticIdealDailyInstanceHours} inst-hrs/day`}
          icon={Activity}
          accent="amber"
        />
        <MetricCard
          title="Money Saved / Month"
          value={formatINR(sim.moneySavedMonthly)}
          badge={`${formatPercent(sim.savingsPct)} savings`}
          subtitle={`Fixed ${formatINR(sim.fixedMonthlyComputeCost)} → Elastic ${formatINR(sim.elasticActualMonthlyComputeCost)}`}
          icon={TrendingDown}
          accent="emerald"
        />
        <MetricCard
          title="SLA Breach Hours"
          value={`${sim.slaBreachCount} hour${sim.slaBreachCount === 1 ? '' : 's'}`}
          badge={
            sim.hardBreachCount > 0
              ? `${sim.hardBreachCount} hard (>100% cap)`
              : sim.slaBreachCount > 0
              ? 'Soft (>70% target)'
              : 'All SLAs met'
          }
          subtitle="Caused by 1-hour scale-up delay"
          icon={sim.slaBreachCount > 0 ? AlertTriangle : CheckCircle2}
          accent={sim.slaBreachCount > 0 ? 'rose' : 'emerald'}
        />
        <MetricCard
          title="Fixed Peak Sizing"
          value={`${sim.peakRequiredInstances} VM${sim.peakRequiredInstances > 1 ? 's' : ''}`}
          subtitle={`${sim.peakRequiredInstances * 720} inst-hrs/month`}
          icon={IndianRupee}
          accent="blue"
        />
      </section>

      {/* Recharts 24-Hour Simulation Chart */}
      <section className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Required vs Actual Instances (After 1-Hour Delay) vs Fixed Peak
            </h2>
            <p className="text-xs text-slate-500">
              Red dots mark hours where actual active instances are below
              required capacity (SLA breach).
            </p>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-700">
            <Clock className="h-3 w-3" />
            Red dot = SLA breach hour
          </span>
        </div>
        <ElasticityChart simulation={sim} height={350} />
      </section>

      {/* Dedicated SLA Breach Highlight Table */}
      <section className="print-card print-break-inside-avoid overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div
          className={`flex items-center justify-between border-b px-5 py-4 ${
            sim.slaBreachCount > 0
              ? 'border-rose-200 bg-rose-50/70'
              : 'border-emerald-200 bg-emerald-50/70'
          }`}
        >
          <div className="flex items-center gap-2">
            {sim.slaBreachCount > 0 ? (
              <AlertTriangle className="h-5 w-5 text-rose-600" />
            ) : (
              <Zap className="h-5 w-5 text-emerald-600" />
            )}
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                SLA Breach Hours ({sim.slaBreachCount})
              </h2>
              <p className="text-xs text-slate-600">
                {sim.slaBreachCount > 0
                  ? 'Every hour where the 1-hour scale-up delay caused running capacity to fall below target utilization.'
                  : 'Your traffic curve has zero scale-up lag breaches for this instance tier.'}
              </p>
            </div>
          </div>
        </div>

        {sim.slaBreachCount > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3">Hour</th>
                  <th className="px-4 py-3 text-right">Traffic (req/s)</th>
                  <th className="px-4 py-3 text-right">Required</th>
                  <th className="px-4 py-3 text-right">Actual</th>
                  <th className="px-4 py-3 text-right">Shortfall</th>
                  <th className="px-4 py-3 text-right">Utilization</th>
                  <th className="px-5 py-3">Severity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {sim.slaBreachHours.map((b) => (
                  <tr key={b.hour} className="bg-rose-50/25">
                    <td className="px-5 py-3 font-mono font-bold text-rose-700">
                      {b.label}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-900">
                      {b.trafficRps}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-900">
                      {b.requiredInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-rose-700">
                      {b.actualInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-bold text-rose-700">
                      -{b.shortfallInstances}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {b.utilizationPct.toFixed(1)}%
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          b.isHardCapacityBreach
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {b.isHardCapacityBreach
                          ? 'HARD (>100%)'
                          : 'TARGET (>70%)'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="p-6 text-center text-xs text-slate-600">
            Tip: Switch to a Flash-Sale Spike preset or smaller instance tier
            (e.g., IaaS Small) to observe scale-up delay SLA breaches in action.
          </div>
        )}
      </section>

      {/* Full 24-Hour Simulation Table */}
      <section className="print-card overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
        <div className="border-b border-slate-200 px-5 py-4">
          <h2 className="text-sm font-bold text-slate-900">
            Complete 24-Hour Simulation Log
          </h2>
          <p className="text-xs text-slate-500">
            Hourly breakdown of traffic, required vs actual instances,
            utilization, and daily compute cost.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Hour</th>
                <th className="px-3 py-2.5 text-right">Req/s</th>
                <th className="px-3 py-2.5 text-right">Required</th>
                <th className="px-3 py-2.5 text-right">Actual (1h lag)</th>
                <th className="px-3 py-2.5 text-right">Fixed Peak</th>
                <th className="px-3 py-2.5 text-right">Util %</th>
                <th className="px-3 py-2.5 text-right">Elastic ₹/hr</th>
                <th className="px-4 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {sim.hours.map((pt) => (
                <tr
                  key={pt.hour}
                  className={pt.isSlaBreach ? 'bg-rose-50/50' : 'hover:bg-slate-50'}
                >
                  <td className="px-4 py-2 font-mono font-semibold text-slate-800">
                    {pt.label}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700">
                    {pt.trafficRps}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-slate-900">
                    {pt.requiredInstances}
                  </td>
                  <td
                    className={`px-3 py-2 text-right font-bold ${
                      pt.isSlaBreach ? 'text-rose-700' : 'text-indigo-700'
                    }`}
                  >
                    {pt.actualInstances}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-500">
                    {pt.fixedPeakInstances}
                  </td>
                  <td className="px-3 py-2 text-right text-slate-700">
                    {pt.utilizationPct.toFixed(1)}%
                  </td>
                  <td className="px-3 py-2 text-right text-slate-800">
                    {formatINR(pt.hourlyCostElastic)}
                  </td>
                  <td className="px-4 py-2">
                    {pt.isSlaBreach ? (
                      <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700">
                        SLA BREACH
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                        OK
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
