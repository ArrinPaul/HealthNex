"use client";

import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useAuth } from "@/contexts/AuthContext";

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
      <dl className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x border-y">
        {[
          ['AI requests, last 30 days', String(stats.totalCalls)],
          ['Completed without error', rate],
          ['Failed requests', String(stats.errorCount)],
        ].map(([label, value]) => (
          <div key={label} className="py-4 sm:px-6 first:sm:pl-0">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="mt-1 text-3xl font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      <section>
        <h2 className="text-base font-semibold mb-3">Requests by feature</h2>
        {features.length === 0 ? (
          <p className="text-sm text-muted-foreground">No AI features have been used in the last 30 days.</p>
        ) : (
          <ul className="max-w-xl divide-y border-y text-sm">
            {features.map(([feature, count]) => (
              <li key={feature} className="flex justify-between py-2.5">
                <span className="capitalize">{feature.replace(/_/g, ' ')}</span>
                <span className="tabular-nums text-muted-foreground">{count}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
