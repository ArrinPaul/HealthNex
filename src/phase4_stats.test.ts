import { describe, it, expect, vi } from 'vitest';
import { getLandingPageStats, refreshSiteStats, countPage } from '../convex/stats';

const run = (fn: any, ctx: any, args: any = {}) => (fn._handler || fn)(ctx, args);

describe('landing stats (Phase 4)', () => {
  it('reads the single precomputed row, not the big tables', async () => {
    const query = vi.fn((t: string) => ({ first: async () => (t === 'siteStats' ? { users: 5000, communityReports: 7, healthData: 30000, alerts: 3, diseaseOutbreaks: 11 } : null) }));
    const out = await run(getLandingPageStats, { db: { query } });
    expect(out).toEqual({ dataNodes: 5000 + 7 + 30000 + 11, alertsSent: 3, activeUsers: 5000, communityReports: 7 });
    expect(query.mock.calls.map((c) => c[0])).toEqual(['siteStats']);
  });

  it('falls back to a capped live count before the first refresh', async () => {
    const query = vi.fn((t: string) => ({ first: async () => null, take: async () => Array(t === 'users' ? 4 : 1).fill({}) }));
    const out = await run(getLandingPageStats, { db: { query } });
    expect(out.activeUsers).toBe(4);
  });

  it('refreshSiteStats counts every page of every table exactly and saves once', async () => {
    const pages: Record<string, number[]> = { users: [2000, 2000, 5], communityReports: [3], healthData: [2000, 1], alerts: [0], diseaseOutbreaks: [9] };
    const seen: Record<string, number> = {};
    const runQuery = vi.fn(async (_ref: any, { table }: any) => {
      const i = (seen[table] = (seen[table] ?? -1) + 1);
      return { count: pages[table][i], cursor: `c${i}`, done: i === pages[table].length - 1 };
    });
    const runMutation = vi.fn();
    await run(refreshSiteStats, { runQuery, runMutation });
    expect(runMutation.mock.calls[0][1]).toEqual({ users: 4005, communityReports: 3, healthData: 2001, alerts: 0, diseaseOutbreaks: 9 });
    expect(runMutation).toHaveBeenCalledTimes(1);
  });

  it('countPage refuses tables outside the list (no reading private tables through it)', async () => {
    await expect(run(countPage, { db: {} }, { table: 'auditLogs', cursor: null })).rejects.toThrow('not countable');
  });
});
