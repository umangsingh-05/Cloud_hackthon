'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  GitCompareArrows,
  Loader2,
  Plus,
} from 'lucide-react';
import {
  DeploymentModelBadge,
  SectionHeader,
  ServiceModelBadge,
} from '@/components/Badges';
import { DatabaseNotice } from '@/components/DatabaseNotice';
import { TrafficChart } from '@/components/charts/TrafficChart';
import { formatINR, formatPercent } from '@/lib/format';
import type { SavedScenarioRecord } from '@/lib/types';

export default function ComparePage() {
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDbUnconfigured, setIsDbUnconfigured] = useState(false);
  const [leftId, setLeftId] = useState<string>('');
  const [rightId, setRightId] = useState<string>('');

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        const res = await fetch('/api/scenarios', { cache: 'no-store' });
        const data = await res.json();
        if (!res.ok) {
          if (data?.code === 'DB_NOT_CONFIGURED') {
            setIsDbUnconfigured(true);
          }
          setError(data?.error || 'Failed to load scenarios.');
          return;
        }
        const list: SavedScenarioRecord[] = data.scenarios || [];
        setScenarios(list);
        if (list[0]) setLeftId(list[0].id);
        if (list[1]) setRightId(list[1].id);
      } catch {
        setError('Network error while fetching saved scenarios.');
      } finally {
        setLoading(false);
      }
    }
    load();
  }, []);

  const left = scenarios.find((s) => s.id === leftId) || null;
  const right = scenarios.find((s) => s.id === rightId) || null;

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 6 · Side-by-Side Analysis"
        title="Scenario Comparison"
        description="Select any two scenarios saved in Neon PostgreSQL to compare their workloads, recommendations, 5-option monthly costs, and scaling results side by side."
      />

      {isDbUnconfigured && error && <DatabaseNotice message={error} />}

      {!isDbUnconfigured && error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error}
        </div>
      )}

      {loading && (
        <div className="flex min-h-[200px] items-center justify-center">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
        </div>
      )}

      {!loading && !isDbUnconfigured && !error && scenarios.length < 2 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <GitCompareArrows className="mx-auto h-8 w-8 text-indigo-500" />
          <h3 className="mt-3 text-base font-bold text-slate-900">
            Save at least two scenarios to compare
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Currently found {scenarios.length} saved scenario
            {scenarios.length === 1 ? '' : 's'} in PostgreSQL. Save two
            different templates (e.g. College ERP and Food Delivery) to unlock
            side-by-side comparison.
          </p>
          <Link
            href="/workload"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
          >
            <Plus className="h-3.5 w-3.5" />
            Configure &amp; Save Workload
          </Link>
        </div>
      )}

      {!loading && scenarios.length >= 2 && (
        <>
          {/* Scenario Selectors */}
          <section className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs md:grid-cols-2">
            <div>
              <label
                htmlFor="cmp-left"
                className="block text-xs font-bold uppercase tracking-wider text-indigo-600"
              >
                Scenario A (Baseline)
              </label>
              <select
                id="cmp-left"
                value={leftId}
                onChange={(e) => setLeftId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-indigo-500"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.application_type})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="cmp-right"
                className="block text-xs font-bold uppercase tracking-wider text-purple-600"
              >
                Scenario B (Comparison)
              </label>
              <select
                id="cmp-right"
                value={rightId}
                onChange={(e) => setRightId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-purple-500"
              >
                {scenarios.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.application_type})
                  </option>
                ))}
              </select>
            </div>
          </section>

          {left && right && (
            <>
              {/* Overlaid 24-Hour Traffic Chart */}
              <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs sm:p-6">
                <h2 className="mb-1 text-base font-bold text-slate-900">
                  24-Hour Traffic Curve Overlay
                </h2>
                <p className="mb-4 text-xs text-slate-500">
                  Solid indigo = {left.name} · Dashed purple = {right.name}
                </p>
                <TrafficChart
                  hourlyTraffic={left.hourly_traffic}
                  compareTraffic={right.hourly_traffic}
                  primaryLabel={left.name}
                  compareLabel={right.name}
                  height={280}
                />
              </section>

              {/* Side-by-Side Comparison Matrix */}
              <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs">
                <div className="border-b border-slate-200 px-5 py-4">
                  <h2 className="text-base font-bold text-slate-900">
                    Detailed Side-by-Side Comparison
                  </h2>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-5 py-3">Metric</th>
                        <th className="px-5 py-3 text-indigo-700">
                          {left.name}
                        </th>
                        <th className="px-5 py-3 text-purple-700">
                          {right.name}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Recommendation
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <ServiceModelBadge
                              model={left.recommended_service_model}
                            />
                            <DeploymentModelBadge
                              model={left.recommended_deployment_model}
                            />
                          </div>
                        </td>
                        <td className="px-5 py-3">
                          <div className="flex flex-wrap gap-1.5">
                            <ServiceModelBadge
                              model={right.recommended_service_model}
                            />
                            <DeploymentModelBadge
                              model={right.recommended_deployment_model}
                            />
                          </div>
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Users / Storage / Egress
                        </td>
                        <td className="px-5 py-3">
                          {left.users.toLocaleString('en-IN')} users ·{' '}
                          {left.storage_gb} GB · {left.data_transfer_out_gb} GB
                        </td>
                        <td className="px-5 py-3">
                          {right.users.toLocaleString('en-IN')} users ·{' '}
                          {right.storage_gb} GB · {right.data_transfer_out_gb}{' '}
                          GB
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Constraints
                        </td>
                        <td className="px-5 py-3">
                          OS Control: {left.needs_os_control ? 'Yes' : 'No'} ·
                          On-Campus: {left.keep_data_on_campus ? 'Yes' : 'No'}
                        </td>
                        <td className="px-5 py-3">
                          OS Control: {right.needs_os_control ? 'Yes' : 'No'} ·
                          On-Campus: {right.keep_data_on_campus ? 'Yes' : 'No'}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Peak / Avg Traffic
                        </td>
                        <td className="px-5 py-3">
                          {left.calculation_result.stats.peakRps} req/s peak (
                          {left.calculation_result.stats.avgRps} avg)
                        </td>
                        <td className="px-5 py-3">
                          {right.calculation_result.stats.peakRps} req/s peak (
                          {right.calculation_result.stats.avgRps} avg)
                        </td>
                      </tr>
                      <tr className="bg-emerald-50/40">
                        <td className="px-5 py-3 font-bold text-slate-900">
                          Lowest Monthly Cost
                        </td>
                        <td className="px-5 py-3 font-extrabold text-emerald-700">
                          {formatINR(
                            left.calculation_result.cheapestOption.totalCost
                          )}{' '}
                          <span className="font-normal text-slate-500">
                            ({left.calculation_result.cheapestOption.label})
                          </span>
                        </td>
                        <td className="px-5 py-3 font-extrabold text-emerald-700">
                          {formatINR(
                            right.calculation_result.cheapestOption.totalCost
                          )}{' '}
                          <span className="font-normal text-slate-500">
                            ({right.calculation_result.cheapestOption.label})
                          </span>
                        </td>
                      </tr>
                      {[
                        'on_demand_iaas',
                        'reserved_iaas',
                        'paas',
                        'saas',
                        'on_premise',
                      ].map((key, idx) => {
                        const lCost = left.calculation_result.costs.find(
                          (c) => c.key === key
                        );
                        const rCost = right.calculation_result.costs.find(
                          (c) => c.key === key
                        );
                        const labels = [
                          'On-demand IaaS',
                          'Reserved IaaS',
                          'PaaS',
                          'SaaS',
                          'On-premise',
                        ];
                        return (
                          <tr key={key}>
                            <td className="px-5 py-2.5 text-slate-600">
                              {labels[idx]}
                            </td>
                            <td className="px-5 py-2.5 font-medium tabular-nums text-slate-900">
                              {lCost ? formatINR(lCost.totalCost) : '—'}
                            </td>
                            <td className="px-5 py-2.5 font-medium tabular-nums text-slate-900">
                              {rCost ? formatINR(rCost.totalCost) : '—'}
                            </td>
                          </tr>
                        );
                      })}
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Over-Provisioning Waste
                        </td>
                        <td className="px-5 py-3">
                          {formatPercent(
                            left.calculation_result.elasticity
                              .overProvisioningWastePct
                          )}
                        </td>
                        <td className="px-5 py-3">
                          {formatPercent(
                            right.calculation_result.elasticity
                              .overProvisioningWastePct
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Elastic Savings / Month
                        </td>
                        <td className="px-5 py-3 font-semibold text-emerald-700">
                          {formatINR(
                            left.calculation_result.elasticity.moneySavedMonthly
                          )}
                        </td>
                        <td className="px-5 py-3 font-semibold text-emerald-700">
                          {formatINR(
                            right.calculation_result.elasticity
                              .moneySavedMonthly
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          SLA Breach Hours
                        </td>
                        <td className="px-5 py-3 font-semibold text-rose-700">
                          {left.calculation_result.elasticity.slaBreachCount} /
                          24h
                        </td>
                        <td className="px-5 py-3 font-semibold text-rose-700">
                          {right.calculation_result.elasticity.slaBreachCount} /
                          24h
                        </td>
                      </tr>
                      <tr>
                        <td className="px-5 py-3 font-semibold text-slate-700">
                          Mixed IaaS Optimal
                        </td>
                        <td className="px-5 py-3">
                          {left.calculation_result.mixedOptimization
                            .optimalReservedCount}{' '}
                          Res ({formatINR(
                            left.calculation_result.mixedOptimization
                              .optimalOption.totalMonthlyCost
                          )}
                          /mo)
                        </td>
                        <td className="px-5 py-3">
                          {right.calculation_result.mixedOptimization
                            .optimalReservedCount}{' '}
                          Res ({formatINR(
                            right.calculation_result.mixedOptimization
                              .optimalOption.totalMonthlyCost
                          )}
                          /mo)
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
