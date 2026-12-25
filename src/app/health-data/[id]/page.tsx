"use client";

import { useParams, useRouter } from 'next/navigation';
import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Stethoscope, User, MapPin, Calendar, Activity, Database, Shield } from 'lucide-react';
import { format } from 'date-fns';
import { useAuth } from '@/contexts/AuthContext';

export default function HealthDataDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { token } = useAuth();
  const record = useQuery(api.healthData.getHealthDataById as any, token ? { token, id: params.id } : "skip");

  if (record === undefined) {
    return <div className="p-12 text-center text-muted-foreground">Loading health record...</div>;
  }

  if (record === null) {
    return (
      <div className="p-12 text-center space-y-4">
        <h2 className="text-2xl font-semibold">Record Not Found</h2>
        <Button onClick={() => router.back()}>Go Back</Button>
      </div>
    );
  }

  const rows: [string, React.ReactNode][] = [
    ['Patient name', <span key="n" className="break-words">{record.data.patientName}</span>],
    ['Age / gender', `${record.data.age} / ${record.data.gender}`],
    ['Location', <span key="l" className="break-words">{record.location?.address || 'Unknown Region'}</span>],
    ['Reported on', format(record.timestamp, 'PPPP p')],
  ];

  return (
    <ProtectedRoute allowedRoles={['admin', 'health-worker']}>
      <div className="max-w-4xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => router.back()} className="gap-2">
          <ArrowLeft className="w-4 h-4" /> Back to Records
        </Button>

        <PageHeader
          eyebrow={`Record ${record._id.slice(-8).toUpperCase()}`}
          title="Health Record"
          actions={record.verified === true ? <Badge variant="outline" className="h-9 px-4 text-xs font-mono font-semibold border-primary/30 text-primary">Verified</Badge> : undefined}
        />

        <section className="sheet dark:!shadow-[8px_8px_0_color-mix(in_oklab,var(--foreground)_22%,transparent)]">
          <p className="text-xs font-mono font-semibold text-muted-foreground border-b-2 border-border px-5 py-3">Patient record</p>
          <dl className="divide-y divide-dashed divide-border">
            {rows.map(([k, v]) => (
              <div key={k} className="grid sm:grid-cols-[10rem_1fr] gap-1 sm:gap-4 px-5 py-3">
                <dt className="text-xs font-mono font-semibold text-muted-foreground">{k}</dt>
                <dd className="font-mono tabular-nums text-sm text-foreground">{v}</dd>
              </div>
            ))}
            <div className="grid sm:grid-cols-[10rem_1fr] gap-1 sm:gap-4 px-5 py-3 items-center">
              <dt className="text-xs font-mono font-semibold text-muted-foreground">Severity</dt>
              <dd className="flex items-center gap-3">
                <div className="meter w-40" style={{ ['--w' as any]: `${(record.severity || 0) * 10}%`, height: 12 }} role="img" aria-label={`Severity ${record.severity || 0} of 10`}><i style={{ width: 'var(--w)' }} /></div>
                <span className="font-mono font-semibold text-sm tabular-nums">{record.severity || 0}/10</span>
              </dd>
            </div>
          </dl>
        </section>

        <section className="border border-border bg-card">
          <p className="flex items-center gap-2 text-xs font-mono font-semibold text-muted-foreground border-b-2 border-border px-5 py-3"><Activity className="w-4 h-4" /> Reported symptoms</p>
          <p className="px-5 py-4 text-base leading-relaxed text-foreground break-words">"{record.notes}"</p>
        </section>

        <div className="pt-4 border-t border-dashed border-border flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-muted-foreground">
          <span className="flex items-center gap-2"><Shield className="w-4 h-4 text-success" /> Encrypted in Transit (TLS)</span>
          <span className="flex items-center gap-2"><Database className="w-4 h-4" /> Synced with Convex</span>
        </div>
      </div>
    </ProtectedRoute>
  );
}
