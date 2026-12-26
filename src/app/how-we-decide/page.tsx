import React from 'react';
import {
  Activity,
  BookOpen,
  Cpu,
  Database,
  Layers,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { SectionHeader } from '@/components/Badges';
import {
  RATE_CARD_TABLE_ROWS,
  RULE_THRESHOLDS,
  SYSTEM_PARAMS,
} from '@/lib/config';

const SERVICE_RULES_DOC = [
  {
    id: 'R-S1',
    outcome: 'IaaS',
    condition: 'needsOsControl == true',
    reason:
      'Custom OS packages, kernels, SSH/root access, or low-level networking require full virtual machines provided only by IaaS.',
  },
  {
    id: 'R-S2',
    outcome: 'IaaS',
    condition: 'keepDataOnCampus == true',
    reason:
      'When compliance restricts data to campus premises, private virtualized infrastructure (IaaS model) is used instead of multi-tenant public SaaS/PaaS.',
  },
  {
    id: 'R-S3',
    outcome: 'SaaS',
    condition: `(users ≤ ${RULE_THRESHOLDS.SAAS_MAX_USERS} AND saasTotal ≤ 1.10 × min(bestIaaS, PaaS)) OR (users ≤ ${RULE_THRESHOLDS.SAAS_SMALL_TEAM_USERS} AND saasTotal ≤ ₹${RULE_THRESHOLDS.SAAS_SMALL_TEAM_MAX_MONTHLY.toLocaleString('en-IN')}/mo)`,
    reason:
      'For smaller teams where turnkey SaaS is affordable or within 10% of infrastructure, eliminating DevOps overhead wins clearly.',
  },
  {
    id: 'R-S4',
    outcome: 'IaaS',
    condition: `peakRps ≥ ${RULE_THRESHOLDS.IAAS_HEAVY_PEAK_RPS} AND (storage ≥ ${RULE_THRESHOLDS.IAAS_HEAVY_STORAGE_GB} GB OR egress ≥ ${RULE_THRESHOLDS.IAAS_HEAVY_EGRESS_GB} GB)`,
    reason:
      'Heavy throughput and bandwidth-intensive platforms save meaningfully with Reserved + On-Demand IaaS instance mixing.',
  },
  {
    id: 'R-S5',
    outcome: 'PaaS',
    condition: 'Default fallback',
    reason:
      'When no OS control or campus-residency requirement applies, PaaS gives startups the fastest time-to-market with managed runtime scaling.',
  },
];

const DEPLOYMENT_RULES_DOC = [
  {
    id: 'R-D1',
    outcome: 'Private',
    condition: `keepDataOnCampus == true AND peakRps ≤ ${RULE_THRESHOLDS.PRIVATE_MAX_PEAK_RPS} AND peak/avg < ${RULE_THRESHOLDS.BURSTY_PEAK_TO_AVG_RATIO}`,
    reason:
      'Strict campus residency with steady load fits inside dedicated on-premise private hardware (400 req/s per unit).',
  },
  {
    id: 'R-D2',
    outcome: 'Hybrid',
    condition: `keepDataOnCampus == true AND (peakRps > ${RULE_THRESHOLDS.PRIVATE_MAX_PEAK_RPS} OR peak/avg ≥ ${RULE_THRESHOLDS.BURSTY_PEAK_TO_AVG_RATIO})`,
    reason:
      'Keeps core sensitive data on campus while bursting extreme or spiky peak traffic into elastic public cloud capacity.',
  },
  {
    id: 'R-D3',
    outcome: 'Community',
    condition: `keepDataOnCampus == false AND app is College/Academic AND users ≥ ${RULE_THRESHOLDS.COMMUNITY_MIN_USERS} AND peakRps ≤ ${RULE_THRESHOLDS.COMMUNITY_MAX_PEAK_RPS}`,
    reason:
      'Mid-sized academic ERP workloads without single-campus lock fit a shared university consortium cloud for shared governance and lower cost.',
  },
  {
    id: 'R-D4',
    outcome: 'Hybrid',
    condition: `keepDataOnCampus == false AND needsOsControl == true AND peakRps ≥ ${RULE_THRESHOLDS.HYBRID_PUBLIC_MIN_PEAK_RPS} AND egress ≥ ${RULE_THRESHOLDS.HYBRID_PUBLIC_MIN_EGRESS_GB} GB`,
    reason:
      'Large OS-controlled startups pair a predictable reserved/dedicated baseline with elastic public edge bursting during surges.',
  },
  {
    id: 'R-D5',
    outcome: 'Public',
    condition: 'Default fallback (keepDataOnCampus == false)',
    reason:
      'Zero upfront hardware CapEx, pay-per-hour billing, and maximum elasticity ideal for general startups.',
  },
];

export default function HowWeDecidePage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Transparent Methodology & Viva Reference"
        title="How We Decide"
        description="CloudWise uses 100% deterministic, rule-based logic and exact arithmetic derived from the ABES Cloud Rate Card — zero black-box AI APIs or hidden multipliers."
      />

      {/* Architecture Flow */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <BookOpen className="h-4 w-4 text-indigo-600" />
          Decision Pipeline Overview
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4">
          {[
            {
              step: '01',
              title: 'Workload Inputs',
              desc: 'Users, 24h req/s curve, storage, egress, OS control, on-campus flag',
              icon: Cpu,
            },
            {
              step: '02',
              title: 'Rate Card Math',
              desc: '720-hour costs for On-demand IaaS, Reserved IaaS, PaaS, SaaS, On-premise',
              icon: Layers,
            },
            {
              step: '03',
              title: 'Elasticity Engine',
              desc: '70% target util, min 1 VM, 1h scale-up lag, SLA breach & waste detection',
              icon: Activity,
            },
            {
              step: '04',
              title: 'Rule Evaluation',
              desc: 'Priority rules emit exactly 1 Service Model + 1 Deployment Model + Neon DB save',
              icon: ShieldCheck,
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-indigo-600">
                    {item.step}
                  </span>
                  <Icon className="h-4 w-4 text-slate-500" />
                </div>
                <div className="mt-2 text-sm font-bold text-slate-900">
                  {item.title}
                </div>
                <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Priority Rules Tables */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-blue-50/70 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">
              Service Model Rules (First Match Wins)
            </h2>
            <p className="text-xs text-slate-600">
              Outputs exactly one of: IaaS, PaaS, or SaaS
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {SERVICE_RULES_DOC.map((r) => (
              <div key={r.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-blue-700">
                    {r.id}
                  </span>
                  <span className="rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-800">
                    → {r.outcome}
                  </span>
                </div>
                <div className="mt-1.5 rounded bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-800">
                  IF {r.condition}
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{r.reason}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
          <div className="border-b border-slate-200 bg-purple-50/70 px-5 py-4">
            <h2 className="text-sm font-bold text-slate-900">
              Deployment Model Rules (First Match Wins)
            </h2>
            <p className="text-xs text-slate-600">
              Outputs exactly one of: Public, Private, Hybrid, or Community
            </p>
          </div>
          <div className="divide-y divide-slate-100">
            {DEPLOYMENT_RULES_DOC.map((r) => (
              <div key={r.id} className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-xs font-bold text-purple-700">
                    {r.id}
                  </span>
                  <span className="rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-800">
                    → {r.outcome}
                  </span>
                </div>
                <div className="mt-1.5 rounded bg-slate-100 px-2 py-1 font-mono text-[11px] text-slate-800">
                  IF {r.condition}
                </div>
                <p className="mt-1.5 text-xs text-slate-600">{r.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core Formulas */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <TrendingUp className="h-4 w-4 text-emerald-600" />
          Exact Calculation Formulas
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl bg-slate-900 p-4 font-mono text-xs text-slate-100">
            <div className="text-sky-300">{`// Elasticity Sizing (per hour)`}</div>
            <div className="mt-1">
              effectiveCap = instanceCapacity × {SYSTEM_PARAMS.TARGET_UTILIZATION}
            </div>
            <div>required[h] = max({SYSTEM_PARAMS.MIN_INSTANCES}, ceil(rps[h] / effectiveCap))</div>
            <div className="mt-2 text-sky-300">{`// 1-Hour Scale-Up Delay`}</div>
            <div>if scaling up: actual[h] = pendingArriving[h]</div>
            <div>pendingArriving[h + 1] = required[h]</div>
            <div>if scaling down: actual[h] = required[h] (immediate)</div>
            <div>SLA Breach = (actual[h] &lt; required[h])</div>
          </div>

          <div className="rounded-xl bg-slate-900 p-4 font-mono text-xs text-slate-100">
            <div className="text-purple-300">{`// Monthly Cost (720 hrs = 30 × 24)`}</div>
            <div className="mt-1">storage = storageGb × ₹2</div>
            <div>egress = dataTransferOutGb × ₹5</div>
            <div>OnDemand = sum(actual[h]) × 30 × rate + storage + egress</div>
            <div>Reserved = peak × 720 × rate × 0.60 + storage + egress</div>
            <div>PaaS = sum(paasActual[h]) × 30 × ₹6 + storage + egress</div>
            <div>SaaS = users × ₹150 + storage + egress</div>
            <div>OnPrem = servers × (240000/36 + 3000) + storage + egress</div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-4 text-xs text-slate-700">
            <strong className="text-indigo-900">
              Bonus · Mixed Reserved + On-Demand Optimizer:
            </strong>{' '}
            Sweeps every integer <code>r ∈ [0, peak]</code> reserved instances.
            For each hour <code>h</code>, burst demand is{' '}
            <code>max(0, actual[h] - r)</code>. Selects the <code>r*</code> that
            globally minimizes monthly compute cost.
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4 text-xs text-slate-700">
            <strong className="text-blue-900">
              Bonus · On-Premise Break-Even Month:
            </strong>{' '}
            Models cash flow as{' '}
            <code>CapEx + m × (OpEx + Storage + Egress)</code> vs{' '}
            <code>m × CloudMonthly</code> over 48 months to find the exact month
            where on-premise cumulative cost catches up to cloud.
          </div>
        </div>
      </section>

      {/* Rate Card + Persistence Note */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs lg:col-span-2">
          <div className="border-b border-slate-200 px-5 py-3">
            <h2 className="text-sm font-bold text-slate-900">
              ABES Cloud Rate Card (Centralized in <code>src/lib/config.ts</code>)
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-[10px] font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-2.5">Option</th>
                  <th className="px-4 py-2.5">Price</th>
                  <th className="px-4 py-2.5">Capacity</th>
                  <th className="px-4 py-2.5">Notes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {RATE_CARD_TABLE_ROWS.map((row) => (
                  <tr key={row.option}>
                    <td className="px-4 py-2 font-semibold text-slate-900">
                      {row.option}
                    </td>
                    <td className="px-4 py-2 text-slate-700">{row.price}</td>
                    <td className="px-4 py-2 text-slate-600">{row.capacity}</td>
                    <td className="px-4 py-2 text-slate-500">{row.notes}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <Database className="h-4 w-4 text-purple-600" />
            Persistence &amp; APIs
          </h2>
          <ul className="mt-3 space-y-2.5 text-xs text-slate-600">
            <li>
              <code className="font-semibold text-slate-900">
                POST /api/estimate
              </code>{' '}
              — Validates workload JSON via Zod and returns complete cost,
              elasticity, break-even, optimization, and recommendation payload.
            </li>
            <li>
              <code className="font-semibold text-slate-900">GET /health</code>{' '}
              — Mandatory hackathon health endpoint returning{' '}
              <code>roll_no</code>, <code>problem: 2</code>, and{' '}
              <code>commit</code> from env vars.
            </li>
            <li>
              <code className="font-semibold text-slate-900">
                GET /api/health
              </code>{' '}
              — Extended health check including live Neon PostgreSQL ping.
            </li>
            <li>
              <code className="font-semibold text-slate-900">
                /api/scenarios &amp; /api/scenarios/[id]
              </code>{' '}
              — Parameterized SQL CRUD against Neon PostgreSQL backing{' '}
              <code>/scenario/[id]</code> share URLs.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
