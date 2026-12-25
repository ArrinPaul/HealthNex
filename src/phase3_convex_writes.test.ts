import { describe, it, expect, vi } from 'vitest';
import { cleanupOrphanedStorage, createReport } from '../convex/communityReports';
import { broadcastAlert } from '../convex/alerts';
import { JWTService } from './lib/jwt';

const call = (fn: any, ctx: any, args: any) => (fn._handler || fn)(ctx, args);
const tok = (id: string) => JWTService.generateToken({ userId: id, email: 'a@b.co', role: 'public-user' });

// db.query(table).filter().first() resolves to `hit` only for the named table
const dbWith = (user: any, hitTable?: string) => ({
  get: vi.fn().mockResolvedValue(user),
  insert: vi.fn().mockResolvedValue('new'),
  query: (table: string) => ({
    filter: () => ({ first: async () => (table === hitTable ? { _id: 'x' } : null) }),
  }),
});

describe('Convex write guards (Phase 3)', () => {
  const me = { _id: 'u1', isActive: true, role: 'public-user', name: 'A' };

  it('cleanupOrphanedStorage refuses files used by credentials or health records, not only reports', async () => {
    for (const table of ['users', 'healthData', 'communityReports']) {
      const del = vi.fn();
      const ctx = { db: dbWith(me, table), storage: { delete: del } };
      await expect(call(cleanupOrphanedStorage, ctx, { token: tok('u1'), storageId: 's1' })).rejects.toThrow('in use');
      expect(del).not.toHaveBeenCalled();
    }
    const del = vi.fn();
    await call(cleanupOrphanedStorage, { db: dbWith(me), storage: { delete: del } }, { token: tok('u1'), storageId: 's1' });
    expect(del).toHaveBeenCalledWith('s1');
  });

  it('createReport enforces length and coordinate limits for direct callers', async () => {
    const ctx = { db: dbWith(me) };
    const ok = { token: tok('u1'), title: 'T', description: 'D', category: 'water', severity: 2, location: { latitude: 10, longitude: 20, address: 'A' } };
    await expect(call(createReport, ctx, { ...ok, title: 'x'.repeat(201) })).rejects.toThrow('Invalid report');
    await expect(call(createReport, ctx, { ...ok, location: { ...ok.location, latitude: 95 } })).rejects.toThrow('Invalid report');
    expect(await call(createReport, ctx, ok)).toBe('new');
  });

  it('broadcastAlert enforces length and radius limits', async () => {
    const hw = { ...me, role: 'health-worker' };
    const ctx = { db: dbWith(hw) };
    const ok = { token: tok('u1'), title: 'Title', message: 'Message', type: 'outbreak', severity: 'high' };
    await expect(call(broadcastAlert, ctx, { ...ok, message: 'm'.repeat(1001) })).rejects.toThrow('Message must be');
    await expect(call(broadcastAlert, ctx, { ...ok, radius: 99999 })).rejects.toThrow('Radius must be');
    expect(await call(broadcastAlert, ctx, { ...ok, radius: 50 })).toBe('new');
  });
});
