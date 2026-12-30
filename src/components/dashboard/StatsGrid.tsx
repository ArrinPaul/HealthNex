"use client";

import { useTranslation } from 'react-i18next';
import { useDashboardAggregates } from '@/services/healthDataService';
import NumberFlow from '@number-flow/react';

interface StatsGridProps {
  statsData?: {
    totalCases: number;
    activeAlerts: number;
    aiInsightsCount: number;
    totalNodes: number;
  };
}

// Label and number only. Trend arrows used to be hardcoded ("+4.2%"), which read as real data; show a
// comparison here only once the backend can supply one.
export default function StatsGrid({ statsData }: StatsGridProps) {
  const { t } = useTranslation();
  const aggregates = useDashboardAggregates();
  const currentStats = statsData || aggregates?.stats;

  const stats = [
    { title: t('activeCases', 'Active cases'), value: currentStats?.totalCases ?? 0 },
    { title: t('activeAlerts', 'Active alerts'), value: currentStats?.activeAlerts ?? 0 },
    { title: t('aiInsights', 'Anomalies flagged'), value: currentStats?.aiInsightsCount ?? 0 },
    { title: t('totalNodes', 'Monitoring sites'), value: currentStats?.totalNodes ?? 0 },
  ];

  return (
    <>
      {stats.map((stat) => (
        <div key={stat.title} className="flex flex-col gap-1 py-4 first:pt-0 last:pb-0 md:py-0 md:px-6 md:first:pl-0 md:last:pr-0">
          <div className="text-xs font-mono font-semibold text-muted-foreground">{stat.title}</div>
          <div className="text-4xl font-mono font-semibold tracking-tight tabular-nums text-foreground">
            {currentStats ? (
              <NumberFlow
                value={Number(stat.value)}
                format={{ notation: 'compact', compactDisplay: 'short', maximumFractionDigits: 1 }}
              />
            ) : (
              <span className="text-muted-foreground">&ndash;</span>
            )}
          </div>
        </div>
      ))}
    </>
  );
}
