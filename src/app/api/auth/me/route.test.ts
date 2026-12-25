import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';

process.env.JWT_SECRET = 'test-jwt-secret-key-for-me-route-tests-min32chars';

const mockQuery = vi.fn();
vi.mock('convex/browser', () => ({
  ConvexHttpClient: class {
    query = (...a: any[]) => mockQuery(...a);
  },
}));
vi.mock('../../../../../convex/_generated/api', () => ({ api: { users: { getSelf: 'getSelf' } } }));

import { GET } from './route';
import { JWTService } from '@/lib/jwt';

const call = () => {
  const token = JWTService.generateToken({ userId: 'u1', email: 'a@b.co', role: 'public-user' });
  return GET(new NextRequest('http://localhost:3000/api/auth/me', { headers: { cookie: `auth-token=${token}` } }));
};

describe('GET /api/auth/me (F1B-01)', () => {
  it('returns 401, not 500, when the session was ended by a password change', async () => {
    mockQuery.mockRejectedValue(new Error('Unauthorized: session ended by a password change'));
    expect((await call()).status).toBe(401);
  });

  it('returns 401 for a disabled account', async () => {
    mockQuery.mockRejectedValue(new Error('[CONVEX Q(users:getSelf)] Uncaught Error: Unauthorized: account is disabled'));
    expect((await call()).status).toBe(401);
  });

  it('still returns 500 for other backend failures', async () => {
    mockQuery.mockRejectedValue(new Error('boom'));
    expect((await call()).status).toBe(500);
  });
});
