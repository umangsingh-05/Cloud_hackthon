'use client';

import React from 'react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatINR, formatINRCompact } from '@/lib/format';
import type { BreakEvenResult } from '@/lib/types';

interface BreakEvenChartProps {
  breakEven: BreakEvenResult;
  height?: number;
}

export function BreakEvenChart({ breakEven, height = 320 }: BreakEvenChartProps) {
  const data = breakEven.points.map((pt) => ({
    month: `M${pt.month}`,
    monthNum: pt.month,
    'On-premise': pt.onPremiseCumulative,
    [breakEven.bestCloudOptionLabel]: pt.bestCloudCumulative,
    'Mixed IaaS (Optimal)': pt.mixedIaasCumulative,
    PaaS: pt.paasCumulative,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 12, right: 20, left: 4, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            interval={5}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v) => formatINRCompact(Number(v))}
            width={66}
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
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          {breakEven.breakEvenMonthBestCloud && (
            <ReferenceLine
              x={`M${breakEven.breakEvenMonthBestCloud}`}
              stroke="#059669"
              strokeDasharray="4 4"
              label={{
                value: `Break-even M${breakEven.breakEvenMonthBestCloud}`,
                position: 'top',
                fill: '#059669',
                fontSize: 11,
                fontWeight: 600,
              }}
            />
          )}
          <Line
            type="monotone"
            dataKey="On-premise"
            stroke="#0f172a"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="Mixed IaaS (Optimal)"
            stroke="#7c3aed"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="PaaS"
            stroke="#2563eb"
            strokeWidth={2}
            strokeDasharray="5 4"
            dot={false}
          />
          {breakEven.bestCloudOptionLabel !== 'PaaS' && (
            <Line
              type="monotone"
              dataKey={breakEven.bestCloudOptionLabel}
              stroke="#10b981"
              strokeWidth={2}
              dot={false}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
