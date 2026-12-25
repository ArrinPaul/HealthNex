import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { middleware } from './middleware';

const post = (headers: Record<string, string>) =>
  middleware(new NextRequest('http://localhost:3000/api/user/profile', {
    method: 'POST',
    headers: { host: 'localhost:3000', ...headers },
  }));

describe('middleware CSRF origin check (AUDIT #7)', () => {
  it('returns 403, not a crash, for Origin: null and garbage values', async () => {
    for (const h of <Record<string, string>[]>[{ origin: 'null' }, { origin: 'not a url' }, { referer: '::::' }]) {
      expect((await post(h)).status).toBe(403);
    }
  });
  it('returns 403 for a foreign origin and passes the check for the same origin', async () => {
    expect((await post({ origin: 'https://evil.example' })).status).toBe(403);
    // same origin passes CSRF, then fails auth (no cookie) with 401
    expect((await post({ origin: 'http://localhost:3000' })).status).toBe(401);
  });
});

describe('public support form (help page)', () => {
  it('lets a logged-out visitor reach /api/support/ticket (it validates and rate limits itself)', async () => {
    const res = await middleware(new NextRequest('http://localhost:3000/api/support/ticket', { method: 'POST', headers: { host: 'localhost:3000' } }));
    expect(res.status).toBe(200); // NextResponse.next(): not 401 and not 403
  });
  it('still blocks anonymous callers on a protected route', async () => {
    const res = await middleware(new NextRequest('http://localhost:3000/api/user/credentials', { method: 'POST', headers: { host: 'localhost:3000', origin: 'http://localhost:3000' } }));
    expect(res.status).toBe(401);
  });
});
