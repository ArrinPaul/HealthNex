import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';

const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({
  ConvexHttpClient: class { mutation = (...a: any[]) => mockMutation(...a); },
}));
vi.mock('../../../../../convex/_generated/api', () => ({ api: { users: { createUser: 'create' }, rateLimit: { consume: 'rate' } } }));

import { POST } from './route';

let n = 0;
const register = (body: object) =>
  POST(new NextRequest('http://localhost:3000/api/auth/register', {
    method: 'POST',
    headers: { 'x-forwarded-for': `10.1.0.${++n}` },
    body: JSON.stringify(body),
  }));

describe('POST /api/auth/register input rules (AUDIT #9)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('rejects a weak password and a bad email without touching the database', async () => {
    expect((await register({ email: 'a@b.co', password: 'password', name: 'A' })).status).toBe(400);
    expect((await register({ email: 'not-an-email', password: 'Str0ng!Pass', name: 'A' })).status).toBe(400);
    expect(mockMutation.mock.calls.some((c) => c[0] === 'create')).toBe(false);
  });

  it('sends the server secret to Convex on a valid sign-up', async () => {
    mockMutation.mockResolvedValue('user1');
    const res = await register({ email: 'a@b.co', password: 'Str0ng!Pass', name: 'A' });
    expect(res.status).toBe(200);
    expect(mockMutation.mock.calls.find((c) => c[0] === 'create')![1].serverSecret).toBe('test-server-secret-0123456789abcdef');
  });
});
