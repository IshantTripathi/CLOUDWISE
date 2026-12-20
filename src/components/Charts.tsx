'use client';

import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BreakEvenResult,
  CostOptionBreakdown,
  ElasticityHourPoint,
} from '@/types/cloudwise';
import { formatInr } from '@/lib/format';

export function TrafficCurveChart({
  hourlyTraffic,
  height = 260,
}: {
  hourlyTraffic: number[];
  height?: number;
}) {
  const data = hourlyTraffic.map((rps, hour) => ({
    label: `${String(hour).padStart(2, '0')}:00`,
    rps,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="trafficGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#2563eb" stopOpacity={0.38} />
              <stop offset="95%" stopColor="#2563eb" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={2} stroke="#64748b" />
          <YAxis tick={{ fontSize: 11 }} stroke="#64748b" unit=" r/s" />
          <Tooltip
            formatter={(value: number) => [`${value} req/s`, 'Traffic']}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #cbd5e1',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Area
            type="monotone"
            dataKey="rps"
            stroke="#2563eb"
            strokeWidth={2.5}
            fill="url(#trafficGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function CostComparisonChart({
  options,
  height = 320,
}: {
  options: CostOptionBreakdown[];
  height?: number;
}) {
  const data = options.map((opt) => ({
    name: opt.name
      .replace('IaaS VM ', 'IaaS ')
      .replace(' (2 vCPU, 4 GB)', '')
      .replace(' (4 vCPU, 8 GB)', '')
      .replace(' (8 vCPU, 16 GB)', '')
      .replace(' (= VM Large)', ''),
    Compute: opt.computeCostInr,
    Storage: opt.storageCostInr,
    Transfer: opt.transferCostInr,
  }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 12, right: 16, left: 10, bottom: 16 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
          <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="#64748b" />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="#64748b"
            tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`}
          />
          <Tooltip
            formatter={(value: number, name: string) => [formatInr(value), name]}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Bar dataKey="Compute" stackId="a" fill="#2563eb" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Storage" stackId="a" fill="#0ea5e9" radius={[0, 0, 0, 0]} />
          <Bar dataKey="Transfer" stackId="a" fill="#6366f1" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ElasticityChart({
  hourlyData,
  height = 340,
}: {
  hourlyData: ElasticityHourPoint[];
  height?: number;
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <ComposedChart data={hourlyData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
          <XAxis dataKey="label" tick={{ fontSize: 11 }} interval={1} stroke="#64748b" />
          <YAxis tick={{ fontSize: 11 }} stroke="#64748b" allowDecimals={false} />
          <Tooltip
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Line
            type="stepAfter"
            dataKey="fixedPeakInstances"
            name="Fixed Peak Provisioning"
            stroke="#94a3b8"
            strokeWidth={2}
            strokeDasharray="6 4"
            dot={false}
          />
          <Bar
            dataKey="requiredInstances"
            name="Required Instances"
            fill="#3b82f6"
            fillOpacity={0.35}
            radius={[4, 4, 0, 0]}
          />
          <Line
            type="stepAfter"
            dataKey="availableInstances"
            name="Actual Available (1-hr Delay)"
            stroke="#10b981"
            strokeWidth={2.8}
            dot={(props) => {
              const { cx, cy, payload } = props;
              if (payload?.isSlaBreach && typeof cx === 'number' && typeof cy === 'number') {
                return (
                  <circle
                    key={`breach-${payload.hour}`}
                    cx={cx}
                    cy={cy}
                    r={5}
                    fill="#ef4444"
                    stroke="#ffffff"
                    strokeWidth={1.5}
                  />
                );
              }
              return <g key={`ok-${payload?.hour ?? Math.random()}`} />;
            }}
          />
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

export function BreakEvenChart({
  breakEven,
  height = 310,
}: {
  breakEven: BreakEvenResult;
  height?: number;
}) {
  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={breakEven.timeline} margin={{ top: 12, right: 20, left: 10, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.22} />
          <XAxis
            dataKey="month"
            tick={{ fontSize: 11 }}
            stroke="#64748b"
            tickFormatter={(m) => `M${m}`}
          />
          <YAxis
            tick={{ fontSize: 11 }}
            stroke="#64748b"
            tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`}
          />
          <Tooltip
            labelFormatter={(m) => `Month ${m}`}
            formatter={(value: number, name: string) => [formatInr(value), name]}
            contentStyle={{
              borderRadius: '12px',
              border: '1px solid #334155',
              backgroundColor: '#0f172a',
              color: '#f8fafc',
              fontSize: '12px',
            }}
          />
          <Legend wrapperStyle={{ fontSize: '12px' }} />
          <Line
            type="monotone"
            dataKey="onPremiseCumulativeInr"
            name="On-Premise (Cumulative)"
            stroke="#ef4444"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="cheapestCloudCumulativeInr"
            name={`Cheapest Cloud (${breakEven.cheapestCloudName})`}
            stroke="#10b981"
            strokeWidth={2.5}
            dot={false}
          />
          <Line
            type="monotone"
            dataKey="onDemandIaasCumulativeInr"
            name="On-Demand IaaS"
            stroke="#3b82f6"
            strokeWidth={1.8}
            strokeDasharray="4 4"
            dot={false}
          />
          {breakEven.breakEvenMonth && breakEven.breakEvenMonth <= breakEven.timeline.length && (
            <ReferenceLine
              x={breakEven.breakEvenMonth}
              stroke="#f59e0b"
              strokeDasharray="4 4"
              label={{
                value: `Break-even: M${breakEven.breakEvenMonth}`,
                position: 'top',
                fill: '#f59e0b',
                fontSize: 11,
              }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
