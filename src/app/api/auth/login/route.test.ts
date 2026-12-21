import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockAction = vi.fn();
const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({
  ConvexHttpClient: class {
    action = (...a: any[]) => mockAction(...a);
    mutation = (...a: any[]) => mockMutation(...a);
  },
}));
vi.mock('../../../../../convex/_generated/api', () => ({
  api: { users: { verifyCredentials: 'verify', updateLastLogin: 'last' }, rateLimit: { consume: 'rate' } },
}));

import { POST } from './route';

const login = (email: string, password: string, ip: string) =>
  POST(new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'x-forwarded-for': ip },
    body: JSON.stringify({ email, password }),
  }));

describe('POST /api/auth/login (AUDIT #1: no hardcoded admin)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('rejects the old test-admin credentials and sets no cookie', async () => {
    mockAction.mockResolvedValue(null);
    const res = await login('admin@test.com', 'password', '10.0.0.1');
    expect(res.status).toBe(401);
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(mockAction).toHaveBeenCalledOnce();
  });

  it('issues a token only for a user that Convex verified', async () => {
    mockAction.mockResolvedValue({ _id: 'u1', email: 'a@b.co', name: 'A', role: 'public-user' });
    const res = await login('a@b.co', 'right-password', '10.0.0.2');
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toContain('auth-token=');
  });
});
