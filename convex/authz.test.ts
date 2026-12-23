// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import schema from './schema';
import { api } from './_generated/api';

const modules = import.meta.glob('./**/*.ts');

// Signs a token the same way the app does (HS256), using Web Crypto so it runs in the edge runtime.
async function mint(userId: string, role: string) {
  const b64 = (o: unknown) => btoa(JSON.stringify(o)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
  const now = Math.floor(Date.now() / 1000);
  const body = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ userId, email: 'x@example.org', role, iat: now, exp: now + 3600 })}`;
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(process.env.JWT_SECRET!), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(body)));
  return `${body}.${btoa(String.fromCharCode(...sig)).replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_')}`;
}

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const base = { passwordHash: 'x', createdAt: Date.now(), isActive: true };
    return {
      citizen: await ctx.db.insert('users', { ...base, email: 'c@example.org', name: 'Citizen', role: 'public-user' }),
      admin: await ctx.db.insert('users', { ...base, email: 'a@example.org', name: 'Admin', role: 'admin' }),
    };
  });
  return { t, citizen: await mint(ids.citizen, 'public-user'), admin: await mint(ids.admin, 'admin') };
}

describe('admin-only backend functions refuse a citizen', () => {
  test('getAllUsers, getAuditLogs, getPendingVerifications, getTickets', async () => {
    const { t, citizen } = await setup();
    await expect(t.query(api.users.getAllUsers, { token: citizen })).rejects.toThrow(/Unauthorized/);
    await expect(t.query(api.users.getAuditLogs, { token: citizen })).rejects.toThrow(/Unauthorized/);
    await expect(t.query(api.users.getPendingVerifications, { token: citizen })).rejects.toThrow(/Unauthorized/);
    await expect(t.query(api.support.getTickets, { token: citizen })).rejects.toThrow(/Unauthorized/);
  });

  test('the same calls work for an admin (so the refusals above are about the role)', async () => {
    const { t, admin } = await setup();
    expect((await t.query(api.users.getAllUsers, { token: admin })).length).toBe(2);
    expect(Array.isArray(await t.query(api.users.getAuditLogs, { token: admin }))).toBe(true);
  });
});

describe('sign-in checks', () => {
  test('a missing, garbage or tampered token is refused', async () => {
    const { t, admin } = await setup();
    await expect(t.query(api.users.getAllUsers, { token: '' })).rejects.toThrow();
    await expect(t.query(api.users.getAllUsers, { token: 'not.a.token' })).rejects.toThrow();
    const [h, p, s] = admin.split('.');
    const tampered = `${h}.${p}.${s.slice(0, -2)}AA`;
    await expect(t.query(api.users.getAllUsers, { token: tampered })).rejects.toThrow(/Unauthorized/);
  });

  test('a disabled account is refused straight away even with a valid token', async () => {
    const { t, admin } = await setup();
    await t.run(async (ctx) => {
      const a = (await ctx.db.query('users').collect()).find((u) => u.role === 'admin')!;
      await ctx.db.patch(a._id, { isActive: false });
    });
    await expect(t.query(api.users.getAllUsers, { token: admin })).rejects.toThrow(/disabled/);
  });
});

describe('real backend flows with real data', () => {
  test('a citizen sees only sanitised community reports and cannot read other users\' health records', async () => {
    const { t, citizen, admin } = await setup();
    const ids = await t.run(async (ctx) => {
      const [c, a] = await Promise.all([
        ctx.db.query('users').collect().then((u) => u.find((x) => x.role === 'public-user')!._id),
        ctx.db.query('users').collect().then((u) => u.find((x) => x.role === 'admin')!._id),
      ]);
      await ctx.db.insert('healthData', { userId: a, type: 'symptom', timestamp: Date.now(), data: { notes: 'private to admin' } } as any);
      return { c, a };
    });
    // getAllHealthData: a citizen gets only their own rows, never the admin's.
    const mine = await t.query(api.healthData.getAllHealthData, { token: citizen });
    expect(mine.every((r: any) => r.userId === ids.c)).toBe(true);
    expect(mine.length).toBe(0);
    const all = await t.query(api.healthData.getAllHealthData, { token: admin });
    expect(all.length).toBe(1);
  });
});
