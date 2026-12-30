"use client";

import { useQuery } from "convex/react";
import { api } from "../../../../convex/_generated/api";
import { PageHeader } from '@/components/ui/page-header';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { useAuth } from '@/contexts/AuthContext';
import { format } from 'date-fns';
import { Loader2 } from 'lucide-react';

const ACTIONS: Record<string, string> = {
  ALERT_BROADCAST: 'Alert sent',
  ALERT_DEACTIVATE: 'Alert turned off',
  ROLE_CHANGE: 'Role changed',
  USER_VERIFICATION: 'Account checked',
  USER_DISABLED: 'Account disabled',
  USER_ENABLED: 'Account enabled',
};
// Hide raw database IDs and empty notes from officials.
const clean = (t: string) => t.replace(/\b[a-z0-9]{32}\b/g, '').replace(/\s*[,;(]?\s*Notes?:\s*None\.?/gi, '').replace(/\s{2,}/g, ' ').trim();

export default function AuditLogPage() {
  const { token } = useAuth();
  const logs = useQuery(api.users.getAuditLogs, token ? { token } : "skip");

  if (!logs) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="space-y-6">
        <PageHeader eyebrow="Admin" title="Activity log" description="Who changed what, and when. Newest first. Shows the latest 100 entries." />

        {logs.length === 0 ? (
          <p className="text-sm text-muted-foreground py-8">Nothing has been logged yet.</p>
        ) : (
          <ul className="divide-y divide-dashed divide-border border-y-2 border-border">
            {logs.map((log: { _id: string; timestamp: number; action: string; details: string; adminName?: string }) => (
              <li key={log._id} className="py-3 grid sm:grid-cols-[11rem_1fr] gap-x-6 gap-y-1">
                <p className="text-xs font-mono text-muted-foreground tabular-nums">{format(log.timestamp, 'd MMM yyyy, h:mm a')}</p>
                <div className="min-w-0">
                  <p className="text-sm font-medium">{ACTIONS[log.action] ?? log.action.replace(/_/g, ' ').toLowerCase().replace(/^./, (c) => c.toUpperCase())} <span className="font-normal text-muted-foreground">by {log.adminName ?? 'a removed account'}</span></p>
                  <p className="text-sm text-muted-foreground break-words">{clean(log.details).slice(0, 300)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </ProtectedRoute>
  );
}
