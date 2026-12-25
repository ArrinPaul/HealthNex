"use client";

import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import dynamic from 'next/dynamic';
import { useDashboardAggregates } from '@/services/healthDataService';

import {
  LineChart, Line, BarChart, Bar,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

const COLORS = ['var(--primary)', '#10b981', '#f59e0b', '#8b5cf6'];
const AXIS_STROKE = 'var(--border)';
const AXIS_TICK = { fontSize: 11, fontWeight: 600, fill: 'var(--muted-foreground)' };
const TOOLTIP_STYLE = {
  backgroundColor: 'var(--popover)',
  border: '1px solid var(--border)',
  borderRadius: '0.25rem',
  fontSize: '11px',
  fontWeight: 600,
  color: 'var(--popover-foreground)',
  boxShadow: 'none',
  padding: '10px 14px'
};

interface ChartsSectionProps {
  compact?: boolean;
  trendsData?: Array<{ month: string; actual: number; predicted?: number }>;
  distributionData?: Array<{ name: string; value: number }>;
}

export default function ChartsSection({ compact, trendsData, distributionData }: ChartsSectionProps) {
  const { t } = useTranslation();
  const [isMounted, setIsMounted] = useState(false);
  const [chartType, setChartType] = useState<"line" | "bar">("line");
  const aggregates = useDashboardAggregates();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const defaultTrends = [
    { month: 'Jan', actual: 45, predicted: 40 },
    { month: 'Feb', actual: 52, predicted: 48 },
    { month: 'Mar', actual: 49, predicted: 50 },
    { month: 'Apr', actual: 63, predicted: 58 },
    { month: 'May', actual: 58, predicted: 62 },
    { month: 'Jun', actual: 74, predicted: 68 },
  ];

  const defaultDistribution = [
    { name: 'Waterborne', value: 12 },
    { name: 'Vector', value: 19 },
    { name: 'Respiratory', value: 25 },
    { name: 'Environmental', value: 8 },
  ];

  const currentTrends = trendsData || aggregates?.trends || defaultTrends;
  const currentDistribution = distributionData || aggregates?.distribution || defaultDistribution;

  if (!isMounted) {
    return <div className="h-full flex items-center justify-center animate-pulse bg-[var(--surface-2)] text-xs font-semibold text-muted-foreground rounded-xl">Loading chart...</div>;
  }

  // Generate dynamic line or bar based on chartType setting
  const renderTrendChart = () => {
    if (chartType === "bar") {
      return (
        <BarChart data={currentTrends} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={AXIS_STROKE} strokeOpacity={0.6} vertical={false} />
          <XAxis
            dataKey="month"
            axisLine={{ stroke: AXIS_STROKE, strokeWidth: 1 }}
            tickLine={false}
            tick={AXIS_TICK}
          />
          <YAxis
            axisLine={{ stroke: AXIS_STROKE, strokeWidth: 1 }}
            tickLine={false}
            tick={AXIS_TICK}
          />
          <Tooltip
            contentStyle={TOOLTIP_STYLE}
            cursor={{ stroke: 'var(--primary)', strokeWidth: 1, strokeDasharray: '4 4' }}
          />
          <Bar dataKey="actual" fill="var(--primary)" radius={[0, 0, 0, 0]} name="Confirmed Cases" />
        </BarChart>
      );
    }

    return (
        <LineChart data={currentTrends} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke={AXIS_STROKE} strokeOpacity={0.6} vertical={false} />
          <XAxis
            dataKey="month"
            axisLine={{ stroke: AXIS_STROKE, strokeWidth: 1 }}
            tickLine={false}
            tick={AXIS_TICK}
          />
          <YAxis
            axisLine={{ stroke: AXIS_STROKE, strokeWidth: 1 }}
            tickLine={false}
            tick={AXIS_TICK}
          />
        <Tooltip
          contentStyle={TOOLTIP_STYLE}
          cursor={{ stroke: 'var(--primary)', strokeWidth: 1, strokeDasharray: '4 4' }}
        />
        <Line
          type="monotone"
          dataKey="actual"
          stroke="var(--primary)"
          strokeWidth={3}
          dot={{ r: 4, fill: 'var(--primary)', strokeWidth: 2, stroke: 'var(--card)' }}
          activeDot={{ r: 6, strokeWidth: 0 }}
          name="Confirmed"
        />
        <Line
          type="monotone"
          dataKey="predicted"
          stroke="#10b981"
          strokeWidth={2}
          strokeDasharray="5 5"
          dot={false}
          name="Predicted"
        />
      </LineChart>
    );
  };

  const ChartContent = (
    <div className="flex-1 min-h-0 w-full p-2 h-full ">
      <ResponsiveContainer width="100%" height="100%">
        {renderTrendChart()}
      </ResponsiveContainer>
    </div>
  );

  if (compact) return ChartContent;

  const total = currentDistribution.reduce((n: number, d: any) => n + Number(d.value || 0), 0) || 1;
  const max = Math.max(1, ...currentDistribution.map((d: any) => Number(d.value || 0)));
  const ranked = [...currentDistribution].sort((x: any, y: any) => Number(y.value) - Number(x.value));

  return (
    <div className="space-y-6">
      <section className="sheet dark:!shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)]">
        <div className="border-b-2 border-border px-5 py-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-mono font-semibold text-muted-foreground">{t('casesTrend', 'Case Trends')}</h3>
          <div className="flex border border-border text-xs font-mono font-semibold" role="group" aria-label="Chart type">
            {(['line', 'bar'] as const).map((k) => (
              <button
                key={k}
                aria-pressed={chartType === k}
                onClick={() => setChartType(k)}
                className={`px-3 h-8 max-md:h-11 capitalize transition-colors ${chartType === k ? 'bg-foreground text-background' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {k}
              </button>
            ))}
          </div>
        </div>
        <div className="h-[340px] p-4">{ChartContent}</div>
      </section>

      <section className="border border-border bg-card">
        <h3 className="text-xs font-mono font-semibold text-muted-foreground border-b-2 border-border px-5 py-3">{t('waterQualityTrend', 'Cases by Category')}</h3>
        <ol className="divide-y divide-dashed divide-border">
          {ranked.map((d: any, i: number) => (
            <li key={d.name} className="grid grid-cols-[1.5rem_1fr_auto] items-center gap-x-3 gap-y-2 px-5 py-3">
              <span className="font-mono text-xs text-muted-foreground tabular-nums">{String(i + 1).padStart(2, '0')}</span>
              <span className="text-sm">{d.name}</span>
              <span className="font-mono text-sm font-semibold tabular-nums">{d.value} <span className="text-xs text-muted-foreground">{Math.round((Number(d.value) / total) * 100)}%</span></span>
              <div className="col-start-2 col-span-2 meter" style={{ ['--w' as any]: `${(Number(d.value) / max) * 100}%`, height: 10 }} role="img" aria-label={`${d.name}: ${d.value}`}><i style={{ width: 'var(--w)' }} /></div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
