'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatHourLabel } from '@/lib/calculations';

interface TrafficChartProps {
  hourlyTraffic: number[];
  height?: number;
  compareTraffic?: number[];
  primaryLabel?: string;
  compareLabel?: string;
}

export function TrafficChart({
  hourlyTraffic,
  height = 280,
  compareTraffic,
  primaryLabel = 'Traffic (req/s)',
  compareLabel = 'Comparison (req/s)',
}: TrafficChartProps) {
  const data = hourlyTraffic.map((val, hour) => ({
    label: formatHourLabel(hour),
    primary: Math.round(val * 100) / 100,
    ...(compareTraffic
      ? { compare: Math.round((compareTraffic[hour] ?? 0) * 100) / 100 }
      : {}),
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="cwTrafficPrimary" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="cwTrafficCompare" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#9333ea" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#9333ea" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            interval={2}
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            width={44}
            unit=""
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#0f172a',
              border: '1px solid #334155',
              borderRadius: '12px',
              color: '#f8fafc',
              fontSize: '12px',
            }}
            labelStyle={{ color: '#94a3b8', fontWeight: 600, marginBottom: 4 }}
            formatter={(value: number, name: string) => [
              `${value} req/s`,
              name === 'primary' ? primaryLabel : compareLabel,
            ]}
          />
          <Area
            type="monotone"
            dataKey="primary"
            stroke="#4f46e5"
            strokeWidth={2.5}
            fillOpacity={1}
            fill="url(#cwTrafficPrimary)"
            activeDot={{ r: 5, fill: '#4f46e5', stroke: '#fff', strokeWidth: 2 }}
          />
          {compareTraffic && (
            <Area
              type="monotone"
              dataKey="compare"
              stroke="#9333ea"
              strokeWidth={2.5}
              strokeDasharray="5 4"
              fillOpacity={1}
              fill="url(#cwTrafficCompare)"
              activeDot={{ r: 5, fill: '#9333ea', stroke: '#fff', strokeWidth: 2 }}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
