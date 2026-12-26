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
} from 'recharts';
import { formatINR, formatINRCompact } from '@/lib/format';
import type { CostBreakdownItem } from '@/lib/types';

interface CostBreakdownChartProps {
  costs: CostBreakdownItem[];
  useFixedPeak?: boolean;
  height?: number;
}

export function CostBreakdownChart({
  costs,
  useFixedPeak = false,
  height = 320,
}: CostBreakdownChartProps) {
  const data = costs.map((item) => ({
    name: item.label.replace('On-demand ', 'OD ').replace('Reserved ', 'Res. '),
    Compute: useFixedPeak ? item.fixedPeakComputeCost : item.computeCost,
    Storage: item.storageCost,
    'Data Transfer': item.dataTransferCost,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="name"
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
          <Legend
            wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }}
            iconType="circle"
          />
          <Bar dataKey="Compute" stackId="cost" fill="#2563eb" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="cost" fill="#6366f1" radius={[0, 0, 0, 0]} />
          <Bar
            dataKey="Data Transfer"
            stackId="cost"
            fill="#a855f7"
            radius={[6, 6, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
