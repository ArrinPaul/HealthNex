import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { isSessionRevoked } from '../convex/lib/jwt';
import { JWTService } from './lib/jwt';

const mockAction = vi.fn();
const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({
  ConvexHttpClient: class {
    action = (...a: any[]) => mockAction(...a);
    mutation = (...a: any[]) => mockMutation(...a);
  },
}));
vi.mock('../convex/_generated/api', () => ({
  api: { users: { changePassword: 'change', updateProfile: 'update' }, rateLimit: { consume: 'rate' } },
}));

import { PATCH } from './app/api/user/profile/route';

let n = 0;
const patch = (body: object) => {
  const token = JWTService.generateToken({ userId: 'u1', email: 'a@b.co', role: 'public-user' });
  return PATCH(new NextRequest('http://localhost:3000/api/user/profile', {
    method: 'PATCH',
    headers: { cookie: `auth-token=${token}`, 'x-forwarded-for': `10.9.0.${++n}` },
    body: JSON.stringify(body),
  }));
};

describe('AUDIT: password change needs the current password and ends old sessions', () => {
  beforeEach(() => vi.resetAllMocks());

  it('isSessionRevoked: tokens older than the change are dead, newer ones live', () => {
    const changedAt = 1_700_000_100_000;
    expect(isSessionRevoked(undefined, 1)).toBe(false);
    expect(isSessionRevoked(changedAt, 1_700_000_000)).toBe(true);
    expect(isSessionRevoked(changedAt, 1_700_000_100)).toBe(false);
    expect(isSessionRevoked(changedAt, undefined)).toBe(true);
  });

  it('refuses a new password without the current one and never calls Convex', async () => {
    const res = await patch({ newPassword: 'Str0ng!Pass' });
    expect(res.status).toBe(400);
    expect(mockAction).not.toHaveBeenCalled();
    expect(mockMutation.mock.calls.some((c) => c[0] === 'update')).toBe(false);
  });

  it('wrong current password: 403 and the profile is not touched', async () => {
    mockAction.mockRejectedValue(new Error('Uncaught Error: Current password is incorrect'));
    const res = await patch({ name: 'New Name', newPassword: 'Str0ng!Pass', currentPassword: 'wrong' });
    expect(res.status).toBe(403);
    expect(mockMutation.mock.calls.some((c) => c[0] === 'update')).toBe(false);
  });

  it('success: server secret sent, session cookie cleared, client told to sign in again', async () => {
    mockAction.mockResolvedValue({ success: true });
    const res = await patch({ newPassword: 'Str0ng!Pass', currentPassword: 'old-pass' });
    expect(res.status).toBe(200);
    expect((await res.json()).reauth).toBe(true);
    expect(mockAction.mock.calls[0][1].serverSecret).toBe('test-server-secret-0123456789abcdef');
    expect(res.headers.get('set-cookie')).toMatch(/auth-token=;/);
  });

  it('does not leak raw backend errors', async () => {
    mockMutation.mockRejectedValue(new Error('[CONVEX M(users:updateProfile)] secret internals'));
    const res = await patch({ name: 'Ok Name' });
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toContain('CONVEX');
  });
});

describe('AUDIT: state-changing GET removed from seed-idsp', () => {
  it('exports POST only (a GET was a CSRF route)', async () => {
    const mod: any = await import('./app/api/health/seed-idsp/route');
    expect(mod.POST).toBeTypeOf('function');
    expect(mod.GET).toBeUndefined();
  });
});
