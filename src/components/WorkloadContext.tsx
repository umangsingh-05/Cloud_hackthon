'use client';

import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { calculateEstimate } from '@/lib/calculations';
import { DEFAULT_TEMPLATE, WORKLOAD_TEMPLATES } from '@/lib/templates';
import type { EstimateResult, WorkloadInput } from '@/lib/types';

interface WorkloadContextValue {
  workload: WorkloadInput;
  estimate: EstimateResult;
  activeTemplateId: string | null;
  setWorkload: (next: WorkloadInput) => void;
  updateWorkload: (patch: Partial<WorkloadInput>) => void;
  applyTemplate: (templateId: string) => void;
  loadWorkloadFromScenario: (input: WorkloadInput) => void;
  resetToDefault: () => void;
}

const WorkloadContext = createContext<WorkloadContextValue | undefined>(undefined);

/**
 * In-session React context holding the active workload configuration for live
 * interactive editing across pages. All persistent storage strictly uses
 * Neon PostgreSQL via /api/scenarios.
 */
export function WorkloadProvider({ children }: { children: React.ReactNode }) {
  const [workload, setWorkloadState] = useState<WorkloadInput>(() => ({
    ...DEFAULT_TEMPLATE.workload,
    hourlyTraffic: [...DEFAULT_TEMPLATE.workload.hourlyTraffic],
  }));
  const [activeTemplateId, setActiveTemplateId] = useState<string | null>(
    DEFAULT_TEMPLATE.id
  );

  const setWorkload = useCallback((next: WorkloadInput) => {
    setWorkloadState({
      ...next,
      hourlyTraffic: [...next.hourlyTraffic],
    });
    setActiveTemplateId(null);
  }, []);

  const updateWorkload = useCallback((patch: Partial<WorkloadInput>) => {
    setWorkloadState((prev) => ({
      ...prev,
      ...patch,
      hourlyTraffic: patch.hourlyTraffic
        ? [...patch.hourlyTraffic]
        : prev.hourlyTraffic,
    }));
    setActiveTemplateId(null);
  }, []);

  const applyTemplate = useCallback((templateId: string) => {
    const template = WORKLOAD_TEMPLATES.find((t) => t.id === templateId);
    if (!template) return;
    setWorkloadState({
      ...template.workload,
      hourlyTraffic: [...template.workload.hourlyTraffic],
    });
    setActiveTemplateId(template.id);
  }, []);

  const loadWorkloadFromScenario = useCallback((input: WorkloadInput) => {
    setWorkloadState({
      ...input,
      hourlyTraffic: [...input.hourlyTraffic],
    });
    setActiveTemplateId(null);
  }, []);

  const resetToDefault = useCallback(() => {
    setWorkloadState({
      ...DEFAULT_TEMPLATE.workload,
      hourlyTraffic: [...DEFAULT_TEMPLATE.workload.hourlyTraffic],
    });
    setActiveTemplateId(DEFAULT_TEMPLATE.id);
  }, []);

  const estimate = useMemo(() => calculateEstimate(workload), [workload]);

  const value = useMemo(
    () => ({
      workload,
      estimate,
      activeTemplateId,
      setWorkload,
      updateWorkload,
      applyTemplate,
      loadWorkloadFromScenario,
      resetToDefault,
    }),
    [
      workload,
      estimate,
      activeTemplateId,
      setWorkload,
      updateWorkload,
      applyTemplate,
      loadWorkloadFromScenario,
      resetToDefault,
    ]
  );

  return (
    <WorkloadContext.Provider value={value}>{children}</WorkloadContext.Provider>
  );
}

export function useWorkload() {
  const ctx = useContext(WorkloadContext);
  if (!ctx) {
    throw new Error('useWorkload must be used inside a WorkloadProvider');
  }
  return ctx;
}
