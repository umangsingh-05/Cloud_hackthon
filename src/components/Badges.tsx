import React from 'react';
import type { DeploymentModel, ServiceModel } from '@/lib/types';

const SERVICE_STYLES: Record<ServiceModel, string> = {
  IaaS: 'bg-blue-50 text-blue-700 ring-blue-200',
  PaaS: 'bg-indigo-50 text-indigo-700 ring-indigo-200',
  SaaS: 'bg-purple-50 text-purple-700 ring-purple-200',
};

const DEPLOYMENT_STYLES: Record<DeploymentModel, string> = {
  Public: 'bg-sky-50 text-sky-700 ring-sky-200',
  Private: 'bg-slate-100 text-slate-800 ring-slate-300',
  Hybrid: 'bg-violet-50 text-violet-700 ring-violet-200',
  Community: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
};

export function ServiceModelBadge({ model }: { model: ServiceModel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${SERVICE_STYLES[model]}`}
    >
      {model}
    </span>
  );
}

export function DeploymentModelBadge({ model }: { model: DeploymentModel }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${DEPLOYMENT_STYLES[model]}`}
    >
      {model}
    </span>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <div className="text-xs font-semibold uppercase tracking-widest text-indigo-600">
            {eyebrow}
          </div>
        )}
        <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {title}
        </h1>
        {description && (
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
