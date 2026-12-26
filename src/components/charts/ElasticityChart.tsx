'use client';

import React from 'react';
import {
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  Bar,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceDot,
} from 'recharts';
import type { ElasticitySimulationResult } from '@/lib/types';

interface ElasticityChartProps {
  simulation: ElasticitySimulationResult;
  height?: number;
}

export function ElasticityChart({
  simulation,
  height = 340,
}: ElasticityChartProps) {
  const data = simulation.hours.map((pt) => ({
    label: pt.label,
    required: pt.requiredInstances,
    actual: pt.actualInstances,
    fixedPeak: pt.fixedPeakInstances,
    breach: pt.isSlaBreach ? pt.actualInstances : null,
    trafficRps: pt.trafficRps,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={data} margin={{ top: 14, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={{ stroke: '#cbd5e1' }}
            interval={1}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#64748b' }}
            tickLine={false}
            axisLine={false}
            width={40}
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
            formatter={(value: number, name: string) => {
              if (name === 'required') return [`${value} instances`, 'Required (70% target)'];
              if (name === 'actual') return [`${value} instances`, 'Actual (1h delay)'];
              if (name === 'fixedPeak') return [`${value} instances`, 'Fixed Peak'];
              return [value, name];
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
          <Bar
            dataKey="required"
            name="Required (ideal)"
            fill="#93c5fd"
            radius={[4, 4, 0, 0]}
            barSize={18}
          />
          <Line
            type="stepAfter"
            dataKey="actual"
            name="Actual (1h delay)"
            stroke="#4f46e5"
            strokeWidth={3}
            dot={{ r: 3, fill: '#4f46e5' }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="fixedPeak"
            name="Fixed Peak"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
          {simulation.slaBreachHours.map((b) => (
            <ReferenceDot
              key={b.hour}
              x={b.label}
              y={b.actualInstances}
              r={6}
              fill="#e11d48"
              stroke="#fff"
              strokeWidth={2}
            />
          ))}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
