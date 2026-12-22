import { describe, it, expect, vi } from 'vitest';
import { safeEqual } from '../convex/lib/serverAuth';
import { purgeExpired } from '../convex/rateLimit';
import { normalizeEmails } from '../convex/migrations';

const run = (fn: any, ctx: any, args: any = {}) => (fn._handler || fn)(ctx, args);

describe('Phase 4 Convex maintenance', () => {
  it('safeEqual: equal strings only', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    for (const bad of ['', 'ab', 'abd', 'abcd', 'ABC']) expect(safeEqual(bad, 'abc')).toBe(false);
  });

  it('purgeExpired deletes expired rows and reschedules itself on a full batch', async () => {
    const rows = Array.from({ length: 500 }, (_, i) => ({ _id: `r${i}` }));
    const del = vi.fn();
    const runAfter = vi.fn();
    const ctx = { db: { query: () => ({ withIndex: () => ({ take: async () => rows }) }), delete: del }, scheduler: { runAfter } };
    expect(await run(purgeExpired, ctx)).toBe(500);
    expect(del).toHaveBeenCalledTimes(500);
    expect(runAfter).toHaveBeenCalledTimes(1);

    runAfter.mockClear();
    const small = { ...ctx, db: { ...ctx.db, query: () => ({ withIndex: () => ({ take: async () => rows.slice(0, 3) }) }) } };
    await run(purgeExpired, small);
    expect(runAfter).not.toHaveBeenCalled();
  });

  it('normalizeEmails: dry run changes nothing; real run lowercases; case-collisions are reported, not merged', async () => {
    const users = [
      { _id: 'a', email: 'Ann@X.com' },
      { _id: 'b', email: 'bob@x.com' },
      { _id: 'c', email: 'Bob@x.com' }, // collides with b
    ];
    const patch = vi.fn();
    const ctx = { db: { query: () => ({ collect: async () => users }), patch } };
    const dry = await run(normalizeEmails, ctx, { dryRun: true });
    expect(patch).not.toHaveBeenCalled();
    expect(dry).toMatchObject({ wouldChangeOrChanged: 1, conflicts: ['Bob@x.com'] });
    await run(normalizeEmails, ctx, { dryRun: false });
    expect(patch).toHaveBeenCalledTimes(1);
    expect(patch).toHaveBeenCalledWith('a', { email: 'ann@x.com' });
  });
});
