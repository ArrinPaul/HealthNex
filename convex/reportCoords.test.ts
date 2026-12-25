// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { expect, test } from 'vitest';
import schema from './schema';
import { api } from './_generated/api';

const modules = import.meta.glob('./**/*.ts');

async function mint(userId: string) {
  const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId, email: 'x@example.org', role: 'public-user', iat: now, exp: now + 3600 })}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(process.env.JWT_SECRET!), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
  return `${body}.${btoa(String.fromCharCode(...sig)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}`;
}

test('createReport rejects NaN, Infinity and out-of-range coordinates', async () => {
  const t = convexTest(schema, modules);
  const id = await t.run((ctx) => ctx.db.insert('users', { passwordHash: 'x', createdAt: Date.now(), isActive: true, email: 'c@example.org', name: 'C', role: 'public-user' }));
  const token = await mint(id);
  const base = { token, title: 't', description: 'd', category: 'health' as const, severity: 1 as const };
  for (const [latitude, longitude] of [[NaN, 10], [10, Infinity], [91, 10], [10, -181]]) {
    await expect(t.mutation(api.communityReports.createReport, { ...base, location: { latitude, longitude, address: 'a' } })).rejects.toThrow(/Invalid report/);
  }
});
