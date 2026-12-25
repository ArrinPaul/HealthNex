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

describe('signed-out community report list is a safe subset (F4-02)', () => {
  test('rounds coordinates, hides address and photo info, cuts description; signed-in keeps full', async () => {
    const { t, citizen } = await setup();
    await t.run(async (ctx) => {
      const u = (await ctx.db.query('users').first())!;
      await ctx.db.insert('communityReports', {
        userId: u._id, title: 'Dirty well', description: 'x'.repeat(300), category: 'water',
        location: { latitude: 28.61394, longitude: 77.20902, address: '12 Some Street' },
        severity: 3, status: 'open', upvotes: 0, downvotes: 0,
        attachmentName: 'photo.jpg', attachmentMimeType: 'image/jpeg', attachmentSize: 10,
        createdAt: Date.now(), updatedAt: Date.now(),
      });
    });
    const [pub] = await t.query(api.communityReports.getReports, {});
    expect(pub!.location).toEqual({ latitude: 28.6, longitude: 77.2 });
    expect(pub!.description).toHaveLength(140);
    expect(pub).not.toHaveProperty('attachmentName');
    expect(pub!.hasAttachment).toBe(false);
    const [priv] = await t.query(api.communityReports.getReports, { token: citizen });
    expect(priv!.location.address).toBe('12 Some Street');
    expect(priv!.description).toHaveLength(300);
  });
});

describe('verifyUser and updateUserRole guard the current state (F11-03, F11-04)', () => {
  async function world() {
    const { t, admin } = await setup();
    const ids = await t.run(async (ctx) => {
      const base = { passwordHash: 'x', createdAt: Date.now(), isActive: true };
      return {
        pending: await ctx.db.insert('users', { ...base, email: 'p@example.org', name: 'P', role: 'public-user', requestedRole: 'health-worker', verificationStatus: 'pending' }),
        approved: await ctx.db.insert('users', { ...base, email: 'h@example.org', name: 'H', role: 'health-worker', requestedRole: 'health-worker', verificationStatus: 'verified' }),
        none: await ctx.db.insert('users', { ...base, email: 'n@example.org', name: 'N', role: 'public-user' }),
        admin: (await ctx.db.query('users').collect()).find((u) => u.role === 'admin')!._id,
      };
    });
    const role = (id: any) => t.run(async (ctx) => ((await ctx.db.get(id)) as any).role);
    return { t, admin, ids, role };
  }

  test('rejecting an approved health worker sets the role back to public-user', async () => {
    const { t, admin, ids, role } = await world();
    await t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.approved, status: 'rejected' });
    expect(await role(ids.approved)).toBe('public-user');
  });

  test('a rejected user cannot be re-approved; a user with no request cannot be approved or rejected', async () => {
    const { t, admin, ids } = await world();
    await t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.pending, status: 'rejected' });
    await expect(t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.pending, status: 'verified' })).rejects.toThrow(/no pending request/);
    await expect(t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.none, status: 'verified' })).rejects.toThrow(/no pending request/);
    await expect(t.mutation(api.users.verifyUser, { token: admin, targetUserId: ids.none, status: 'rejected' })).rejects.toThrow(/no pending request/);
  });

  test('an admin cannot change their own role', async () => {
    const { t, admin, ids } = await world();
    await expect(t.mutation(api.users.updateUserRole, { token: admin, targetUserId: ids.admin, newRole: 'public-user' })).rejects.toThrow(/own role/);
  });

  test('the last active admin can never be demoted', async () => {
    const { t, ids } = await world();
    const other = await t.run(async (ctx) => ctx.db.insert('users', { passwordHash: 'x', createdAt: Date.now(), isActive: true, email: 'o@example.org', name: 'O', role: 'health-worker' }));
    await expect(t.mutation(api.users.updateUserRole, { token: await mint(other, 'health-worker'), targetUserId: ids.admin, newRole: 'public-user' })).rejects.toThrow(/last remaining admin/);
  });
});

describe('health records: everyone keeps their own, nobody reads another user\'s by id (F6-02)', () => {
  test('a citizen saves and lists own records (vault); a health worker reads only own record by id; admin reads any', async () => {
    const { t, citizen, admin } = await setup();
    const hw = await t.run(async (ctx) => ctx.db.insert('users', { passwordHash: 'x', createdAt: Date.now(), isActive: true, email: 'w@example.org', name: 'W', role: 'health-worker' }));
    const hwTok = await mint(hw, 'health-worker');
    const citizenRec = await t.mutation(api.healthData.addHealthData, { token: citizen, type: 'symptom', data: {} });
    expect((await t.query(api.healthData.getUserHealthData, { token: citizen })).length).toBe(1);
    await expect(t.query(api.healthData.getHealthDataById, { token: citizen, id: citizenRec })).resolves.toBeTruthy();
    const mine = await t.mutation(api.healthData.addHealthData, { token: hwTok, type: 'symptom', data: {} });
    const other = await t.run(async (ctx) => {
      const a = (await ctx.db.query('users').collect()).find((u) => u.role === 'admin')!._id;
      return ctx.db.insert('healthData', { userId: a, type: 'symptom', data: {}, timestamp: Date.now() });
    });
    expect((await t.query(api.healthData.getHealthDataById, { token: hwTok, id: mine }))!._id).toBe(mine);
    await expect(t.query(api.healthData.getHealthDataById, { token: hwTok, id: other })).rejects.toThrow(/Unauthorized/);
    expect((await t.query(api.healthData.getHealthDataById, { token: admin, id: mine }))!._id).toBe(mine);
  });
});
