import { describe, it, expect, vi } from 'vitest';
import { getPendingOutbreaks } from '../convex/diseases';
import { getReports } from '../convex/communityReports';
import { syncInstitutionalData } from '../convex/externalData';
import { JWTService } from './lib/jwt';

const call = (fn: any, ctx: any, args: any) => (fn._handler || fn)(ctx, args);
const tok = (userId: string, role: string) => JWTService.generateToken({ userId, email: 'a@b.co', role });

describe('Phase 3: Convex public surface', () => {
  it('getPendingOutbreaks rejects public users and needs a token', async () => {
    const ctx = { db: { get: vi.fn().mockResolvedValue({ _id: 'u1', role: 'public-user', isActive: true }) } };
    await expect(call(getPendingOutbreaks, ctx, { token: tok('u1', 'public-user') })).rejects.toThrow('Unauthorized');
    await expect(call(getPendingOutbreaks, ctx, {})).rejects.toThrow();
  });

  it('getPendingOutbreaks works for health workers and is capped', async () => {
    const take = vi.fn().mockResolvedValue([{ _id: 'o1' }]);
    const ctx = {
      db: {
        get: vi.fn().mockResolvedValue({ _id: 'hw', role: 'health-worker', isActive: true }),
        query: () => ({ withIndex: () => ({ order: () => ({ take }) }) }),
      },
    };
    expect(await call(getPendingOutbreaks, ctx, { token: tok('hw', 'health-worker') })).toHaveLength(1);
    expect(take).toHaveBeenCalledWith(200);
  });

  it('getReports hides reporter ids and storage ids, flags only the caller\'s own reports, and is capped', async () => {
    const rows = [
      { _id: 'r1', userId: 'me', attachmentStorageId: 's1', title: 'mine' },
      { _id: 'r2', userId: 'other', title: 'theirs' },
    ];
    const take = vi.fn().mockResolvedValue(rows);
    const ctx = { db: { query: () => ({ order: () => ({ take }) }) } };

    const signedIn = await call(getReports, ctx, { token: tok('me', 'public-user') });
    expect(signedIn.map((r: any) => r.isMine)).toEqual([true, false]);
    const anon = await call(getReports, ctx, {});
    expect(anon.every((r: any) => r.isMine === false)).toBe(true);
    for (const r of [...signedIn, ...anon]) {
      expect(r).not.toHaveProperty('userId');
      expect(r).not.toHaveProperty('attachmentStorageId');
    }
    expect(take).toHaveBeenCalledWith(200);
  });

  it('syncInstitutionalData is internal (not callable by clients)', () => {
    expect((syncInstitutionalData as any).isInternal).toBe(true);
  });
});
