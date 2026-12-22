import { test, expect } from '@playwright/test';
import { createHmac } from 'node:crypto';

const b64 = (o: object | Buffer) => Buffer.from(o instanceof Buffer ? o : JSON.stringify(o)).toString('base64url');
const sign = (secret: string, header: object, payload: object) => {
  const body = `${b64(header)}.${b64(payload)}`;
  return `${body}.${createHmac('sha256', secret).update(body).digest('base64url')}`;
};
const admin = { userId: 'x', email: 'a@b.co', role: 'admin', iat: Math.floor(Date.now() / 1000), exp: Math.floor(Date.now() / 1000) + 3600 };
const meWith = (request: any, token: string) => request.get('/api/auth/me', { headers: { cookie: `auth-token=${token}` } });

test.describe('forged sessions are rejected', () => {
  test('alg:none (unsigned) admin token', async ({ request }) => {
    const token = `${b64({ alg: 'none', typ: 'JWT' })}.${b64(admin)}.`;
    expect((await meWith(request, token)).status()).toBe(401);
  });

  test('admin token signed with the wrong secret', async ({ request }) => {
    const token = sign('not-the-real-secret-0123456789abcdef0123', { alg: 'HS256', typ: 'JWT' }, admin);
    expect((await meWith(request, token)).status()).toBe(401);
    expect((await request.get('/api/admin/users', { headers: { cookie: `auth-token=${token}` } })).status()).toBe(401);
  });

  test('payload edited after signing (role escalation)', async ({ request }) => {
    const good = sign('not-the-real-secret-0123456789abcdef0123', { alg: 'HS256', typ: 'JWT' }, { ...admin, role: 'public-user' });
    const [h, , s] = good.split('.');
    expect((await meWith(request, `${h}.${b64(admin)}.${s}`)).status()).toBe(401);
  });

  test('expired token signed with the real secret', async ({ request }) => {
    test.skip(!process.env.JWT_SECRET, 'needs JWT_SECRET in the test environment (set in CI)');
    const old = { ...admin, iat: 1_600_000_000, exp: 1_600_003_600 };
    const token = sign(process.env.JWT_SECRET!, { alg: 'HS256', typ: 'JWT' }, old);
    expect((await meWith(request, token)).status()).toBe(401);
  });
});

test.describe('cross-site and abuse protections', () => {
  test('state-changing API calls from another origin get 403', async ({ request }) => {
    for (const origin of ['https://evil.example', 'null']) {
      const res = await request.patch('/api/user/profile', { headers: { origin }, data: { name: 'x' } });
      expect(res.status()).toBe(403);
    }
  });

  test('repeated login attempts from one address are throttled', async ({ request }) => {
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) {
      const res = await request.post('/api/auth/login', {
        data: { email: 'nobody@example.com', password: 'wrong-password' },
        headers: { 'x-forwarded-for': '198.51.100.77' },
      });
      statuses.push(res.status());
    }
    expect(statuses).toContain(429);
  });
});
