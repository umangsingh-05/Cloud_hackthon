import React from 'react';
import type { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  icon: LucideIcon;
  accent?: 'blue' | 'indigo' | 'purple' | 'emerald' | 'amber' | 'rose';
  badge?: string;
}

const ACCENT_STYLES = {
  blue: {
    iconBg: 'bg-blue-50 text-blue-600 ring-blue-100',
    badge: 'bg-blue-50 text-blue-700',
  },
  indigo: {
    iconBg: 'bg-indigo-50 text-indigo-600 ring-indigo-100',
    badge: 'bg-indigo-50 text-indigo-700',
  },
  purple: {
    iconBg: 'bg-purple-50 text-purple-600 ring-purple-100',
    badge: 'bg-purple-50 text-purple-700',
  },
  emerald: {
    iconBg: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
    badge: 'bg-emerald-50 text-emerald-700',
  },
  amber: {
    iconBg: 'bg-amber-50 text-amber-600 ring-amber-100',
    badge: 'bg-amber-50 text-amber-700',
  },
  rose: {
    iconBg: 'bg-rose-50 text-rose-600 ring-rose-100',
    badge: 'bg-rose-50 text-rose-700',
  },
};

export function MetricCard({
  title,
  value,
  subtitle,
  icon: Icon,
  accent = 'indigo',
  badge,
}: MetricCardProps) {
  const styles = ACCENT_STYLES[accent];
  return (
    <div className="print-card print-break-inside-avoid rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs transition hover:border-indigo-200 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            {title}
          </p>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-slate-900">
            {value}
          </p>
        </div>
        <div
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset ${styles.iconBg}`}
        >
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {(subtitle || badge) && (
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {badge && (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${styles.badge}`}
            >
              {badge}
            </span>
          )}
          {subtitle && (
            <span className="text-xs text-slate-500">{subtitle}</span>
          )}
        </div>
      )}
    </div>
  );
}
