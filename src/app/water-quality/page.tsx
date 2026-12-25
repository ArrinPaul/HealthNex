"use client";

import { useState } from 'react';
import Link from 'next/link';
import { useTranslation } from 'react-i18next';
import { useMutation } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import { useAuth } from '@/contexts/AuthContext';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { PageHeader } from '@/components/ui/page-header';
import WaterSearch from '@/components/water/WaterSearch';
import WaterResults from '@/components/water/WaterResults';

export default function WaterQualityPage() {
  const { t } = useTranslation();
  const { token } = useAuth();
  const trackUsage = useMutation(api.usage.trackUsage as any);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<any>(null);

  const handleResults = (data: any) => {
    setResults(data);
    if (data && token) {
      trackUsage({ token, feature: 'water_quality', status: 'success' }).catch(() => {});
    }
  };

  return (
    <ProtectedRoute allowedRoles={['admin', 'health-worker']}>
      <div className="flex flex-col relative">
        <PageHeader eyebrow="Water" title={t('waterQuality')} description="Enter a place to estimate water contamination risk from current rain, humidity and temperature. This is an estimate, not a lab test of the water." />

        <div className="grid lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-2 space-y-6">
            <WaterSearch onResults={handleResults} loading={loading} setLoading={setLoading} />
            {results && <WaterResults results={results} />}
          </div>

          <aside className="space-y-6 text-sm">
            <section className="border border-border border-l-4 border-l-destructive bg-card p-4">
              <h2 className="text-xs font-mono font-semibold text-muted-foreground">If water looks or smells unsafe</h2>
              <ol className="list-decimal pl-5 mt-3 space-y-2 text-muted-foreground">
                <li>Stop using it for drinking and cooking.</li>
                <li>Boil it at a rolling boil for at least one minute, then let it cool in a clean, covered container.</li>
                <li>If you cannot boil it, use chlorine tablets as the label says.</li>
                <li>Tell the health centre, and file a <Link href="/community-reports" className="text-primary underline underline-offset-2">community report</Link> so others are warned.</li>
              </ol>
            </section>
            <section>
              <h2 className="text-xs font-mono font-semibold text-muted-foreground pb-2 border-b-2">What the estimate uses</h2>
              <p className="mt-3 text-muted-foreground">Heavy rain and warm, humid weather raise the risk of contaminated water. The tool reads current weather for your place. It cannot see your actual water source, so confirm with a test kit or the local water authority.</p>
            </section>
          </aside>
        </div>
      </div>
    </ProtectedRoute>
  );
}
