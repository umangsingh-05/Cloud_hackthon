'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  HardDrive,
  Network,
  RotateCcw,
  Save,
  ShieldCheck,
  Terminal,
  Users,
} from 'lucide-react';
import { useWorkload } from '@/components/WorkloadContext';
import { SectionHeader } from '@/components/Badges';
import { TrafficChart } from '@/components/charts/TrafficChart';
import { SaveScenarioModal } from '@/components/SaveScenarioModal';
import { TRAFFIC_PRESETS, WORKLOAD_TEMPLATES } from '@/lib/templates';
import { RATE_CARD } from '@/lib/config';
import { formatHourLabel } from '@/lib/calculations';
import { formatINR } from '@/lib/format';
import type { IaaSTier } from '@/lib/types';

export default function WorkloadPage() {
  const {
    workload,
    estimate,
    activeTemplateId,
    updateWorkload,
    applyTemplate,
    resetToDefault,
  } = useWorkload();
  const [saveOpen, setSaveOpen] = useState(false);

  const handleHourChange = (hour: number, raw: string) => {
    const num = Number(raw);
    const safe = Number.isFinite(num) ? Math.max(0, Math.min(100_000, num)) : 0;
    const next = [...workload.hourlyTraffic];
    next[hour] = safe;
    updateWorkload({ hourlyTraffic: next });
  };

  const handleScaleTraffic = (multiplier: number) => {
    const next = workload.hourlyTraffic.map((v) =>
      Math.max(0, Math.round(v * multiplier))
    );
    updateWorkload({ hourlyTraffic: next });
  };

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 1 · Input Parameters"
        title="Workload Configuration"
        description="Start from a startup template or enter your custom users, storage, egress, OS/data-residency requirements, and 24-hour request-per-second curve."
        actions={
          <>
            <button
              type="button"
              onClick={resetToDefault}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
            <button
              type="button"
              onClick={() => setSaveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700"
            >
              <Save className="h-3.5 w-3.5" />
              Save Scenario
            </button>
          </>
        }
      />

      {/* Template Picker */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900">
          Choose a Template (Editable)
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Select one of the four ABES hackathon workload templates; every value
          below can be freely customized.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {WORKLOAD_TEMPLATES.map((tpl) => {
            const active = activeTemplateId === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => applyTemplate(tpl.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-indigo-500 bg-indigo-50/70 ring-2 ring-indigo-100'
                    : 'border-slate-200 hover:border-indigo-300 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-slate-900">
                    {tpl.name}
                  </span>
                  {active && (
                    <span className="rounded-full bg-indigo-600 px-2 py-0.5 text-[10px] font-bold text-white">
                      Active
                    </span>
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">{tpl.tagline}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Form + Live Summary */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          {/* Basic Inputs */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
            <h2 className="text-base font-bold text-slate-900">
              Application &amp; Capacity Parameters
            </h2>

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="wl-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Scenario / Project Name
                </label>
                <input
                  id="wl-name"
                  type="text"
                  value={workload.name || ''}
                  onChange={(e) => updateWorkload({ name: e.target.value })}
                  placeholder="e.g., My Startup MVP"
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
              </div>

              <div>
                <label
                  htmlFor="wl-type"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Application Type
                </label>
                <select
                  id="wl-type"
                  value={workload.applicationType}
                  onChange={(e) =>
                    updateWorkload({ applicationType: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  <option value="College ERP">College ERP</option>
                  <option value="Food Delivery">Food Delivery</option>
                  <option value="E-commerce">E-commerce</option>
                  <option value="Video Streaming">Video Streaming</option>
                  <option value="Custom">Custom</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="wl-users"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <Users className="h-3.5 w-3.5 text-indigo-500" />
                  Number of Users
                </label>
                <input
                  id="wl-users"
                  type="number"
                  min={1}
                  max={10000000}
                  value={workload.users}
                  onChange={(e) =>
                    updateWorkload({
                      users: Math.max(1, Math.round(Number(e.target.value) || 1)),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  SaaS billed at ₹150/user/month ={' '}
                  {formatINR(workload.users * 150)}
                </p>
              </div>

              <div>
                <label
                  htmlFor="wl-tier"
                  className="block text-xs font-semibold text-slate-700"
                >
                  IaaS Instance Tier (for IaaS &amp; Elasticity)
                </label>
                <select
                  id="wl-tier"
                  value={workload.iaasTier}
                  onChange={(e) =>
                    updateWorkload({ iaasTier: e.target.value as IaaSTier })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                >
                  {Object.values(RATE_CARD.IAAS_TIERS).map((tier) => (
                    <option key={tier.id} value={tier.id}>
                      {tier.label} — ₹{tier.pricePerHour}/hr ({tier.capacityRps}{' '}
                      req/s, {tier.effectiveCapacityRps} eff.)
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="wl-storage"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <HardDrive className="h-3.5 w-3.5 text-blue-500" />
                  Storage Required (GB)
                </label>
                <input
                  id="wl-storage"
                  type="number"
                  min={0}
                  step="any"
                  value={workload.storageGb}
                  onChange={(e) =>
                    updateWorkload({
                      storageGb: Math.max(0, Number(e.target.value) || 0),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Cost at ₹2/GB/mo = {formatINR(workload.storageGb * 2)}
                </p>
              </div>

              <div>
                <label
                  htmlFor="wl-egress"
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-700"
                >
                  <Network className="h-3.5 w-3.5 text-purple-500" />
                  Data Transfer Out (GB / month)
                </label>
                <input
                  id="wl-egress"
                  type="number"
                  min={0}
                  step="any"
                  value={workload.dataTransferOutGb}
                  onChange={(e) =>
                    updateWorkload({
                      dataTransferOutGb: Math.max(
                        0,
                        Number(e.target.value) || 0
                      ),
                    })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                />
                <p className="mt-1 text-[11px] text-slate-500">
                  Cost at ₹5/GB = {formatINR(workload.dataTransferOutGb * 5)}
                </p>
              </div>
            </div>

            {/* Boolean Requirement Toggles */}
            <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
              <button
                type="button"
                role="switch"
                aria-checked={workload.needsOsControl}
                onClick={() =>
                  updateWorkload({ needsOsControl: !workload.needsOsControl })
                }
                className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                  workload.needsOsControl
                    ? 'border-blue-500 bg-blue-50/70 ring-1 ring-blue-200'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Terminal
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      workload.needsOsControl
                        ? 'text-blue-600'
                        : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      OS-Level Control
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Requires root/SSH, custom kernels, system daemons, or
                      low-level networking.
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    workload.needsOsControl
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {workload.needsOsControl ? 'YES' : 'NO'}
                </span>
              </button>

              <button
                type="button"
                role="switch"
                aria-checked={workload.keepDataOnCampus}
                onClick={() =>
                  updateWorkload({
                    keepDataOnCampus: !workload.keepDataOnCampus,
                  })
                }
                className={`flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition ${
                  workload.keepDataOnCampus
                    ? 'border-purple-500 bg-purple-50/70 ring-1 ring-purple-200'
                    : 'border-slate-200 bg-slate-50/50 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <ShieldCheck
                    className={`mt-0.5 h-5 w-5 shrink-0 ${
                      workload.keepDataOnCampus
                        ? 'text-purple-600'
                        : 'text-slate-400'
                    }`}
                  />
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      Keep Data On Campus
                    </div>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Compliance mandate requiring storage and sensitive data to
                      stay on-premise.
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    workload.keepDataOnCampus
                      ? 'bg-purple-600 text-white'
                      : 'bg-slate-200 text-slate-700'
                  }`}
                >
                  {workload.keepDataOnCampus ? 'YES' : 'NO'}
                </span>
              </button>
            </div>
          </section>

          {/* 24-Hour Traffic Editor */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  24-Hour Traffic Curve (req/s)
                </h2>
                <p className="text-xs text-slate-500">
                  Adjust all 24 hourly request-per-second values directly or
                  apply a quick traffic shape preset.
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => handleScaleTraffic(0.5)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  0.5×
                </button>
                <button
                  type="button"
                  onClick={() => handleScaleTraffic(1.5)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  1.5×
                </button>
                <button
                  type="button"
                  onClick={() => handleScaleTraffic(2)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                >
                  2×
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {Object.entries(TRAFFIC_PRESETS).map(([key, preset]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    updateWorkload({ hourlyTraffic: [...preset.values] })
                  }
                  className="rounded-full border border-indigo-200 bg-indigo-50/70 px-3 py-1 text-[11px] font-semibold text-indigo-700 transition hover:bg-indigo-100"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <TrafficChart
                hourlyTraffic={workload.hourlyTraffic}
                height={240}
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
              {workload.hourlyTraffic.map((val, hour) => (
                <div
                  key={hour}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-2.5"
                >
                  <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                    <span>{formatHourLabel(hour)}</span>
                    <span className="text-indigo-600">{val}</span>
                  </div>
                  <input
                    type="number"
                    min={0}
                    max={100000}
                    value={val}
                    aria-label={`Traffic at ${formatHourLabel(hour)}`}
                    onChange={(e) => handleHourChange(hour, e.target.value)}
                    className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-900 outline-none focus:border-indigo-500"
                  />
                  <input
                    type="range"
                    min={0}
                    max={Math.max(500, Math.ceil(estimate.stats.peakRps * 1.25))}
                    value={val}
                    aria-label={`Slider for ${formatHourLabel(hour)}`}
                    onChange={(e) => handleHourChange(hour, e.target.value)}
                    className="cw-slider mt-1.5 w-full cursor-pointer"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Sticky Live Preview Sidebar */}
        <aside className="space-y-4">
          <div className="sticky top-22 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
            <div className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
              Live Calculation Preview
            </div>
            <div className="mt-3 rounded-xl bg-gradient-to-br from-[#0b1124] to-[#1f2964] p-4 text-white">
              <div className="text-[11px] text-indigo-200">
                Recommended Architecture
              </div>
              <div className="mt-1 text-xl font-extrabold">
                {estimate.recommendation.serviceModel} +{' '}
                {estimate.recommendation.deploymentModel}
              </div>
              <div className="mt-3 flex items-center justify-between border-t border-white/15 pt-2.5 text-xs">
                <span className="text-indigo-200">Cheapest Option</span>
                <span className="font-bold text-emerald-300">
                  {formatINR(estimate.cheapestOption.totalCost)}/mo
                </span>
              </div>
              <div className="mt-1 text-right text-[11px] text-slate-300">
                {estimate.cheapestOption.label}
              </div>
            </div>

            <div className="mt-4 space-y-2 text-xs">
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Peak Traffic</span>
                <span className="font-semibold text-slate-900">
                  {estimate.stats.peakRps} req/s (
                  {formatHourLabel(estimate.stats.peakHour)})
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Average Traffic</span>
                <span className="font-semibold text-slate-900">
                  {estimate.stats.avgRps} req/s
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Burstiness (Peak / Avg)</span>
                <span className="font-semibold text-slate-900">
                  {estimate.stats.peakToAvgRatio}×
                </span>
              </div>
              <div className="flex justify-between border-t border-slate-100 py-2">
                <span className="text-slate-500">On-demand IaaS</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(estimate.costs[0].totalCost)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">Reserved IaaS</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(estimate.costs[1].totalCost)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">PaaS</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(estimate.costs[2].totalCost)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">SaaS</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(estimate.costs[3].totalCost)}
                </span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-500">On-premise</span>
                <span className="font-semibold text-slate-900">
                  {formatINR(estimate.costs[4].totalCost)}
                </span>
              </div>
            </div>

            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/recommendations"
                className="flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
              >
                View Cloud Recommendation
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                href="/cost-comparison"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Compare Monthly Costs
              </Link>
              <Link
                href="/elasticity"
                className="flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                Run Elasticity Simulator
              </Link>
            </div>
          </div>
        </aside>
      </div>

      <SaveScenarioModal open={saveOpen} onClose={() => setSaveOpen(false)} />
    </div>
  );
}
