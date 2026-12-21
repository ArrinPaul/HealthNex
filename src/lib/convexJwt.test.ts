import { describe, it, expect, vi, afterEach } from 'vitest';

describe('convex/lib/jwt (AUDIT #2: no fallback secret)', () => {
  const saved = process.env.JWT_SECRET;
  afterEach(() => {
    process.env.JWT_SECRET = saved;
    vi.resetModules();
  });

  it('refuses to load without JWT_SECRET', async () => {
    delete process.env.JWT_SECRET;
    vi.resetModules();
    await expect(import('../../convex/lib/jwt')).rejects.toThrow('JWT_SECRET must be set');
  });

  it('rejects a token signed with the old public fallback key', async () => {
    process.env.JWT_SECRET = 'a-real-secret-that-is-not-the-fallback-0123456789';
    vi.resetModules();
    const { JWTService } = await import('../lib/jwt');
    const { verifyJWT } = await import('../../convex/lib/jwt');
    process.env.JWT_SECRET = 'fallback-dev-secret-key-change-in-production-minimum-32-chars';
    vi.resetModules();
    const forged = (await import('../lib/jwt')).JWTService.generateToken({ userId: 'x', email: 'a@b.co', role: 'admin' });
    expect(await verifyJWT(forged)).toBeNull();
    expect(JWTService).toBeDefined();
  });
});
