import { describe, it, expect, vi } from 'vitest';
import { addHealthData, getAllHealthData } from '../convex/healthData';
import { JWTService } from './lib/jwt';

const call = (fn: any, ctx: any, args: any) => (fn._handler || fn)(ctx, args);
const tok = (id: string) => JWTService.generateToken({ userId: id, email: 'a@b.co', role: 'public-user' });
const active = { _id: 'u1', isActive: true, role: 'admin', name: 'A', email: 'a@b.co' };

describe('healthData limits (Phase 3)', () => {
  it('addHealthData rejects oversized data and notes, accepts a normal record', async () => {
    const insert = vi.fn().mockResolvedValue('id1');
    const ctx = { db: { get: vi.fn().mockResolvedValue(active), insert } };
    const base = { token: tok('u1'), type: 'vitals' };
    await expect(call(addHealthData, ctx, { ...base, data: { blob: 'x'.repeat(20_000) } })).rejects.toThrow('too large');
    await expect(call(addHealthData, ctx, { ...base, data: {}, notes: 'n'.repeat(2001) })).rejects.toThrow('too large');
    expect(await call(addHealthData, ctx, { ...base, data: { bp: '120/80' } })).toBe('id1');
    expect(insert).toHaveBeenCalledTimes(1);
  });

  it('getAllHealthData caps at 500 and looks up each user once', async () => {
    const records = Array.from({ length: 6 }, (_, i) => ({ _id: `r${i}`, userId: i % 2 ? 'ua' : 'ub' }));
    const take = vi.fn().mockResolvedValue(records);
    const get = vi.fn().mockImplementation(async (id: string) => (id === 'u1' ? active : { name: id, email: `${id}@x.co` }));
    const ctx = { db: { get, query: () => ({ order: () => ({ take }) }) } };
    const out = await call(getAllHealthData, ctx, { token: tok('u1') });
    expect(take).toHaveBeenCalledWith(500);
    expect(out).toHaveLength(6);
    const lookups = get.mock.calls.map((c) => c[0]).filter((id) => id === 'ua' || id === 'ub');
    expect(lookups.sort()).toEqual(['ua', 'ub']);
  });
});
