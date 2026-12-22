"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "@/contexts/AuthContext";

function WorkQueue({ token }: { token: string | null }) {
  const users = useQuery(api.users.getAllUsers as any, token ? { token } : "skip");
  const pending = useQuery(api.users.getPendingVerifications as any, token ? { token } : "skip");
  const tickets = useQuery(api.support.getTickets as any, token ? { token } : "skip");
  const alerts = useQuery(api.alerts.getActiveAlerts as any);
  const openTickets = tickets?.filter((t: any) => t.status !== 'closed').length;
  const items: [string, number | undefined, string][] = [
    ['Accounts waiting for approval', pending?.length, 'Check the Verification tab'],
    ['Open support requests', openTickets, 'Open the Tickets tab'],
    ['Active alerts', alerts?.length, 'Visible to all users'],
    ['Registered users', users?.length, 'All roles'],
  ];
  return (
    <section>
      <h2 className="text-base font-semibold mb-2">Right now</h2>
      <dl className="grid grid-cols-2 lg:grid-cols-4 border-y [&>div]:border-b [&>div:nth-child(odd)]:border-r lg:[&>div]:border-b-0 lg:[&>div]:border-r">
        {items.map(([label, n, hint]) => (
          <div key={label} className="py-4 px-4 min-w-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{n ?? '—'}</dd>
            <p className="text-sm text-muted-foreground">{hint}</p>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function UsageStats() {
  const { token } = useAuth();
  const stats = useQuery(api.usage.getUsageStats as any, token ? { token, days: 30 } : "skip");

  if (!stats) {
    return <div className="text-muted-foreground text-sm font-medium">Loading…</div>;
  }

  const rate = stats.totalCalls > 0 ? `${Math.round((stats.successCount / stats.totalCalls) * 100)}%` : 'No calls yet';
  const features = Object.entries(stats.byFeature as Record<string, number>);
  return (
    <div className="space-y-8">
      <WorkQueue token={token} />
      <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x border-y sm:[&>div]:px-6 sm:[&>div:first-child]:pl-0">
        {[
          ['AI requests (30 days)', String(stats.totalCalls)],
          ['Succeeded', rate],
          ['Failed', String(stats.errorCount)],
        ].map(([label, value]) => (
          <div key={label} className="py-4">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h2 className="text-base font-semibold mb-3">AI tools used</h2>
        {features.length === 0 ? (
          <p className="text-sm text-muted-foreground">No AI features have been used in the last 30 days.</p>
        ) : (
          <ul className="max-w-xl divide-y border-y text-sm">
            {features.map(([feature, count]) => (
              <li key={feature} className="flex justify-between py-2.5">
                <span className="capitalize">{feature === 'dashboard_view' ? 'Dashboard question box' : feature.replace(/_/g, ' ')}</span>
                <span className="tabular-nums text-muted-foreground">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
