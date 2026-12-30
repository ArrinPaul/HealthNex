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
      worker: await ctx.db.insert('users', { ...base, email: 'w@example.org', name: 'Worker', role: 'health-worker' }),
      admin: await ctx.db.insert('users', { ...base, email: 'a@example.org', name: 'Admin', role: 'admin' }),
    };
  });
  return { t, citizen: await mint(ids.citizen, 'public-user'), admin: await mint(ids.admin, 'admin'), worker: await mint(ids.worker, 'health-worker') };
}

describe('alert resolve / reactivate', () => {
  test('resolving twice logs once; reactivate logs and is staff-only', async () => {
    const { t, citizen, worker } = await setup();
    const alertId = await (t as any).mutation(api.alerts.broadcastAlert, { token: worker, title: 'Test alert', message: 'Something', type: 'health_alert', severity: 'high', radius: 10 });
    await (t as any).mutation(api.alerts.deactivateAlert, { token: worker, alertId });
    await (t as any).mutation(api.alerts.deactivateAlert, { token: worker, alertId });
    await expect((t as any).mutation(api.alerts.reactivateAlert, { token: citizen, alertId })).rejects.toThrow(/Unauthorized/);
    await (t as any).mutation(api.alerts.reactivateAlert, { token: worker, alertId });
    await (t as any).mutation(api.alerts.reactivateAlert, { token: worker, alertId });
    const logs = await t.run(async (ctx) => (await ctx.db.query('auditLogs').collect()).map((l: any) => l.action));
    expect(logs.filter((a: string) => a === 'ALERT_DEACTIVATE')).toHaveLength(1);
    expect(logs.filter((a: string) => a === 'ALERT_REACTIVATE')).toHaveLength(1);
    expect(((await t.run(async (ctx) => ctx.db.get(alertId))) as any)?.isActive).toBe(true);
  });
});
