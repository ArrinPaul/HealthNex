import { describe, it, expect, vi } from 'vitest';
import { queryWithAuth } from '../convex/lib/withAuth';
import { JWTService } from './lib/jwt';

describe('queryWithAuth account check (AUDIT #5)', () => {
  const token = JWTService.generateToken({ userId: 'u1', email: 'a@b.co', role: 'admin' });
  const fn: any = queryWithAuth({ args: {}, handler: async () => 'ok' });
  const run = (doc: any) => (fn._handler || fn)({ db: { get: vi.fn().mockResolvedValue(doc) } }, { token });

  it('lets an active user through', async () => {
    expect(await run({ _id: 'u1', isActive: true })).toBe('ok');
  });
  it('blocks a disabled user even though the token is still valid', async () => {
    await expect(run({ _id: 'u1', isActive: false })).rejects.toThrow('disabled');
  });
  it('blocks a deleted user', async () => {
    await expect(run(null)).rejects.toThrow('disabled');
  });
});
