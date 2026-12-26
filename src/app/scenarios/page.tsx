'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  ExternalLink,
  FolderKanban,
  GitCompareArrows,
  Loader2,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  DeploymentModelBadge,
  SectionHeader,
  ServiceModelBadge,
} from '@/components/Badges';
import { DatabaseNotice } from '@/components/DatabaseNotice';
import { SaveScenarioModal } from '@/components/SaveScenarioModal';
import { formatDate, formatINR } from '@/lib/format';
import type { SavedScenarioRecord } from '@/lib/types';

export default function ScenariosPage() {
  const [scenarios, setScenarios] = useState<SavedScenarioRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDbUnconfigured, setIsDbUnconfigured] = useState(false);
  const [query, setQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);

  const loadScenarios = useCallback(async () => {
    setLoading(true);
    setError(null);
    setIsDbUnconfigured(false);
    try {
      const res = await fetch('/api/scenarios', { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        if (data?.code === 'DB_NOT_CONFIGURED') {
          setIsDbUnconfigured(true);
        }
        setError(data?.error || 'Failed to load scenarios.');
        setScenarios([]);
        return;
      }
      setScenarios(data.scenarios || []);
    } catch {
      setError('Network error while connecting to /api/scenarios.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadScenarios();
  }, [loadScenarios]);

  const handleCopy = async (id: string) => {
    const url = `${window.location.origin}/scenario/${id}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDelete = async (id: string, name: string) => {
    if (!window.confirm(`Delete saved scenario "${name}" from PostgreSQL?`)) {
      return;
    }
    setDeletingId(id);
    try {
      const res = await fetch(`/api/scenarios/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const data = await res.json();
        setError(data?.error || 'Failed to delete scenario.');
        return;
      }
      setScenarios((prev) => prev.filter((s) => s.id !== id));
    } catch {
      setError('Network error while deleting scenario.');
    } finally {
      setDeletingId(null);
    }
  };

  const filtered = scenarios.filter((s) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      s.name.toLowerCase().includes(q) ||
      s.application_type.toLowerCase().includes(q) ||
      s.recommended_service_model.toLowerCase().includes(q) ||
      s.recommended_deployment_model.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Step 5 · Neon PostgreSQL Persistence"
        title="Saved Scenarios"
        description="Every saved scenario persists across restarts and redeployments in Neon PostgreSQL with a unique shareable /scenario/[id] permalink."
        actions={
          <>
            <button
              type="button"
              onClick={loadScenarios}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <Link
              href="/compare"
              className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <GitCompareArrows className="h-3.5 w-3.5" />
              Compare Two
            </Link>
            <button
              type="button"
              onClick={() => setSaveOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Current
            </button>
          </>
        }
      />

      {isDbUnconfigured && error && <DatabaseNotice message={error} />}

      {!isDbUnconfigured && error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-700">
          {error}
        </div>
      )}

      {/* Search bar */}
      {!isDbUnconfigured && scenarios.length > 0 && (
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by scenario name, app type, service model, or deployment model..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 shadow-xs outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
          />
        </div>
      )}

      {/* Loading state */}
      {loading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="h-4 w-1/2 rounded bg-slate-200" />
              <div className="mt-3 h-3 w-1/3 rounded bg-slate-100" />
              <div className="mt-6 h-8 w-full rounded bg-slate-100" />
            </div>
          ))}
        </div>
      )}

      {/* Empty state */}
      {!loading && !isDbUnconfigured && !error && filtered.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
            <FolderKanban className="h-6 w-6" />
          </div>
          <h3 className="mt-4 text-base font-bold text-slate-900">
            {query ? 'No matching scenarios found' : 'No saved scenarios yet'}
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            {query
              ? 'Try clearing your search filter.'
              : 'Configure a workload and save it to Neon PostgreSQL to generate a permanent shareable /scenario/[id] link.'}
          </p>
          {!query && (
            <button
              type="button"
              onClick={() => setSaveOpen(true)}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Save Active Workload
            </button>
          )}
        </div>
      )}

      {/* Scenario Cards Grid */}
      {!loading && filtered.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((s) => (
            <div
              key={s.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      href={`/scenario/${s.id}`}
                      className="block truncate text-base font-bold text-slate-900 hover:text-indigo-700"
                    >
                      {s.name}
                    </Link>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {s.application_type} · Saved {formatDate(s.created_at)}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                      Lowest / mo
                    </div>
                    <div className="text-base font-extrabold text-emerald-700">
                      {formatINR(s.estimated_monthly_best_cost)}
                    </div>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <ServiceModelBadge model={s.recommended_service_model} />
                  <DeploymentModelBadge model={s.recommended_deployment_model} />
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {s.users.toLocaleString('en-IN')} users
                  </span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                    {s.storage_gb} GB / {s.data_transfer_out_gb} GB out
                  </span>
                </div>

                {s.description && (
                  <p className="mt-2.5 line-clamp-2 text-xs text-slate-600">
                    {s.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-1.5">
                  <Link
                    href={`/scenario/${s.id}`}
                    className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                  >
                    View Report
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleCopy(s.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {copiedId === s.id ? (
                      <>
                        <Check className="h-3 w-3 text-emerald-600" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Share Link
                      </>
                    )}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={deletingId === s.id}
                  onClick={() => handleDelete(s.id, s.name)}
                  className="inline-flex items-center gap-1 rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                  aria-label={`Delete ${s.name}`}
                >
                  {deletingId === s.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <SaveScenarioModal
        open={saveOpen}
        onClose={() => {
          setSaveOpen(false);
          loadScenarios();
        }}
      />
    </div>
  );
}
