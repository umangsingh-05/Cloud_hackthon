'use client';

import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts';
import { formatINR, formatINRCompact } from '@/lib/format';
import type { MixedOptimizationResult } from '@/lib/types';

interface MixedOptimizationChartProps {
  mixed: MixedOptimizationResult;
  height?: number;
}

export function MixedOptimizationChart({
  mixed,
  height = 280,
}: MixedOptimizationChartProps) {
  const data = mixed.sweep.map((opt) => ({
    label: `${opt.reservedCount} Res`,
    reservedCount: opt.reservedCount,
    Reserved: opt.reservedMonthlyCost,
    'On-demand Burst': opt.onDemandMonthlyCost,
    total: opt.totalComputeCost,
    isOptimal: opt.reservedCount === mixed.optimalReservedCount,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 10, right: 16, left: 4, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#475569' }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatINRCompact(Number(v))}
            width={62}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '12px',
              color: '#f8fafc',
              fontSize: '12px',
            }}
            labelStyle={{ color: '#e2e8f0', fontWeight: 700, marginBottom: 4 }}
            formatter={(value: number, name: string) => [formatINR(value), name]}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '6px' }} />
          <Bar dataKey="Reserved" stackId="mix" fill="#3b82f6">
            {data.map((entry) => (
              <Cell
                key={`r-${entry.reservedCount}`}
                fill={entry.isOptimal ? '#059669' : '#3b82f6'}
              />
            ))}
          </Bar>
          <Bar
            dataKey="On-demand Burst"
            stackId="mix"
            fill="#8b5cf6"
            radius={[6, 6, 0, 0]}
          >
            {data.map((entry) => (
              <Cell
                key={`o-${entry.reservedCount}`}
                fill={entry.isOptimal ? '#34d399' : '#8b5cf6'}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
