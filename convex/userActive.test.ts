// @vitest-environment edge-runtime
/// <reference types="vite/client" />
import { convexTest } from 'convex-test';
import { describe, expect, test } from 'vitest';
import schema from './schema';
import { api } from './_generated/api';

const modules = import.meta.glob('./**/*.ts');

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
      admin2: await ctx.db.insert('users', { ...base, email: 'a2@example.org', name: 'Admin Two', role: 'admin' }),
      worker: await ctx.db.insert('users', { ...base, email: 'w@example.org', name: 'Worker', role: 'public-user', requestedRole: 'health-worker', verificationStatus: 'pending' as const }),
    };
  });
  return { t, ids, admin: await mint(ids.admin, 'admin'), citizen: await mint(ids.citizen, 'public-user') };
}

describe('setUserActive', () => {
  test('a citizen cannot disable anyone', async () => {
    const { t, ids, citizen } = await setup();
    await expect(t.mutation(api.users.setUserActive, { token: citizen, targetUserId: ids.admin, active: false })).rejects.toThrow(/Unauthorized/);
  });

  test('an admin cannot disable themselves', async () => {
    const { t, ids, admin } = await setup();
    await expect(t.mutation(api.users.setUserActive, { token: admin, targetUserId: ids.admin, active: false })).rejects.toThrow(/own account/);
  });

  test('the last active admin cannot be disabled, but another admin can once a second exists', async () => {
    const { t, ids, admin } = await setup();
    await t.mutation(api.users.setUserActive, { token: admin, targetUserId: ids.admin2, active: false }); // 2 admins -> allowed
    const admin2 = await mint(ids.admin2, 'admin');
    await expect(t.mutation(api.users.setUserActive, { token: admin, targetUserId: ids.admin, active: false })).rejects.toThrow(/own account/);
    // admin2 is now disabled, so admin is the only active admin: nobody else can disable them either
    await expect(t.mutation(api.users.setUserActive, { token: admin2, targetUserId: ids.admin, active: false })).rejects.toThrow(/Unauthorized/);
  });

  test('disable then enable writes both audit entries and a disabled token is refused', async () => {
    const { t, ids, admin, citizen } = await setup();
    await t.mutation(api.users.setUserActive, { token: admin, targetUserId: ids.citizen, active: false });
    await expect(t.query(api.users.getSelf, { token: citizen })).rejects.toThrow(/disabled/);
    await t.mutation(api.users.setUserActive, { token: admin, targetUserId: ids.citizen, active: true });
    expect((await t.query(api.users.getSelf, { token: citizen }))?.isActive).toBe(true);
    const actions = (await t.query(api.users.getAuditLogs, { token: admin })).map((l: any) => l.action);
    expect(actions).toEqual(expect.arrayContaining(['USER_DISABLED', 'USER_ENABLED']));
  });
});

describe('rejection note', () => {
  test('a rejection reason is trimmed to 200 characters and stored for the user', async () => {
    const { t, ids, admin } = await setup();
    await t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.worker, status: 'rejected', adminNotes: `  ${'x'.repeat(300)}  ` });
    const u = await t.run((ctx) => ctx.db.get(ids.worker));
    expect(u?.verificationStatus).toBe('rejected');
    expect(u?.verificationNote).toBe('x'.repeat(200));
  });

  test('a rejection without a reason stores none', async () => {
    const { t, ids, admin } = await setup();
    await t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.worker, status: 'rejected' });
    expect((await t.run((ctx) => ctx.db.get(ids.worker)))?.verificationNote).toBeUndefined();
  });
});

describe('credential lookup', () => {
  test('a worker with no document is not "legacy"; a recorded file name is', async () => {
    const { t, ids, admin } = await setup();
    expect(await t.query(api.users.getVerificationDocumentUrl, { token: admin, targetUserId: ids.worker })).toMatchObject({ url: null, isLegacy: false });
    await t.run((ctx) => ctx.db.patch(ids.worker, { verificationDocName: 'licence.pdf' }));
    expect(await t.query(api.users.getVerificationDocumentUrl, { token: admin, targetUserId: ids.worker })).toMatchObject({ isLegacy: true, fileName: 'licence.pdf' });
  });
});

describe('assessor prompt', () => {
  test('someone who finished onboarding is not asked again', async () => {
    const { t, ids, citizen } = await setup();
    expect((await t.query(api.healthAssessments.getAssessmentStatus, { token: citizen }))?.needsOnboarding).toBe(true);
    await t.run((ctx) => ctx.db.patch(ids.citizen, { onboardingCompleted: true }));
    expect((await t.query(api.healthAssessments.getAssessmentStatus, { token: citizen }))?.needsOnboarding).toBe(false);
  });
});
