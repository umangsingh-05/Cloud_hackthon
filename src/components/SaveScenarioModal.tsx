'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Check, Copy, ExternalLink, Loader2, Save, X } from 'lucide-react';
import { useWorkload } from './WorkloadContext';
import { formatINR } from '@/lib/format';

interface SaveScenarioModalProps {
  open: boolean;
  onClose: () => void;
}

export function SaveScenarioModal({ open, onClose }: SaveScenarioModalProps) {
  const { workload, estimate } = useWorkload();
  const [name, setName] = useState(
    workload.name || `${workload.applicationType} Scenario`
  );
  const [description, setDescription] = useState(workload.description || '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedInfo, setSavedInfo] = useState<{
    id: string;
    shareUrl: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  React.useEffect(() => {
    if (open) {
      setName(workload.name || `${workload.applicationType} Scenario`);
      setDescription(workload.description || '');
      setError(null);
      setSavedInfo(null);
      setCopied(false);
    }
  }, [open, workload.name, workload.description, workload.applicationType]);

  if (!open) return null;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (name.trim().length < 2) {
      setError('Please enter a scenario name of at least 2 characters.');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/scenarios', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...workload,
          name: name.trim(),
          description: description.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Failed to save scenario.');
        return;
      }
      setSavedInfo({ id: data.id, shareUrl: data.shareUrl });
    } catch {
      setError('Network error while saving scenario. Please try again.');
    } finally {
      setSaving(false);
    }
  }

  async function handleCopy() {
    if (!savedInfo) return;
    const fullUrl = `${window.location.origin}${savedInfo.shareUrl}`;
    await navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Save Scenario to PostgreSQL
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Stores workload inputs, cost breakdown, recommendation, and 24-hour
              simulation persistently in Neon PostgreSQL.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {savedInfo ? (
          <div className="mt-5 space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-emerald-800">
                <Check className="h-4 w-4" />
                Scenario saved successfully!
              </div>
              <p className="mt-1 text-xs text-emerald-700">
                Shareable URL generated. Anyone with this link can inspect the
                saved report and export it as PDF.
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Shareable Scenario URL
              </label>
              <div className="mt-1.5 flex items-center gap-2">
                <input
                  readOnly
                  value={`${typeof window !== 'undefined' ? window.location.origin : ''}${savedInfo.shareUrl}`}
                  className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700"
                />
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Close
              </button>
              <Link
                href={savedInfo.shareUrl}
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:from-blue-700 hover:to-indigo-700"
              >
                Open Scenario
                <ExternalLink className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-xs">
              <div>
                <span className="text-slate-500">Recommended</span>
                <div className="mt-0.5 font-semibold text-slate-900">
                  {estimate.recommendation.serviceModel} ·{' '}
                  {estimate.recommendation.deploymentModel}
                </div>
              </div>
              <div>
                <span className="text-slate-500">Lowest Monthly Cost</span>
                <div className="mt-0.5 font-semibold text-emerald-700">
                  {formatINR(estimate.cheapestOption.totalCost)} (
                  {estimate.cheapestOption.label})
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="scenario-name"
                className="block text-xs font-semibold text-slate-700"
              >
                Scenario Name *
              </label>
              <input
                id="scenario-name"
                type="text"
                required
                maxLength={120}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g., Campus ERP Baseline Q1"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="scenario-desc"
                className="block text-xs font-semibold text-slate-700"
              >
                Description (optional)
              </label>
              <textarea
                id="scenario-desc"
                rows={2}
                maxLength={1000}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Notes for team or hackathon demo..."
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {error}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:from-blue-700 hover:to-indigo-700 disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    Save Scenario
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
