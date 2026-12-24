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
      hw1: await ctx.db.insert('users', { ...base, email: 'h1@example.org', name: 'HW1', role: 'health-worker' }),
      hw2: await ctx.db.insert('users', { ...base, email: 'h2@example.org', name: 'HW2', role: 'health-worker' }),
      admin: await ctx.db.insert('users', { ...base, email: 'a@example.org', name: 'Admin', role: 'admin' }),
    };
  });
  return {
    t,
    citizen: await mint(ids.citizen, 'public-user'),
    hw1: await mint(ids.hw1, 'health-worker'),
    hw2: await mint(ids.hw2, 'health-worker'),
    admin: await mint(ids.admin, 'admin'),
  };
}

const vitals = { bloodPressure: '120/80', heartRate: 72, bloodSugar: 98, hydration: 2.4 };

describe('health data rules (F5-03, F5-09, F6-03)', () => {
  test.each([
    ['heart rate too low', 'vitals', { ...vitals, heartRate: -5 }],
    ['heart rate too high', 'vitals', { ...vitals, heartRate: 300 }],
    ['blood pressure 300/10', 'vitals', { ...vitals, bloodPressure: '300/10' }],
    ['systolic not above diastolic', 'vitals', { ...vitals, bloodPressure: '80/120' }],
    ['not a blood pressure', 'vitals', { ...vitals, bloodPressure: 'high' }],
    ['blood sugar too high', 'vitals', { ...vitals, bloodSugar: 801 }],
    ['hydration too high', 'vitals', { ...vitals, hydration: 21 }],
    ['negative age', 'symptom', { patientName: 'A', age: -1 }],
    ['age 500', 'symptom', { patientName: 'A', age: 500 }],
    ['whitespace-only name', 'symptom', { patientName: '   ', age: 30 }],
    ['name over 100', 'symptom', { patientName: 'x'.repeat(101), age: 30 }],
    ['pH 15', 'water_test', { pH: 15, turbidity: 1 }],
    ['turbidity 1001', 'water_test', { pH: 7, turbidity: 1001 }],
  ] as const)('rejects %s', async (_n, type, data) => {
    const { t, citizen } = await setup();
    await expect(t.mutation(api.healthData.addHealthData, { token: citizen, type, data })).rejects.toThrow();
  });

  test('rejects bad severity, long notes, future date, long address', async () => {
    const { t, citizen } = await setup();
    const base = { token: citizen, type: 'vitals' as const, data: vitals };
    for (const severity of [0, 99, -50, 5.5]) {
      await expect(t.mutation(api.healthData.addHealthData, { ...base, severity })).rejects.toThrow(/Severity/);
    }
    await expect(t.mutation(api.healthData.addHealthData, { ...base, notes: 'n'.repeat(2001) })).rejects.toThrow(/too (large|long)/);
    await expect(t.mutation(api.healthData.addHealthData, { ...base, timestamp: Date.now() + 86_400_000 })).rejects.toThrow(/future/);
    await expect(t.mutation(api.healthData.addHealthData, { ...base, location: { latitude: 0, longitude: 0, address: 'a'.repeat(201) } })).rejects.toThrow(/200/);
  });

  test('stores the chosen date and severity, and drops unknown keys (F5-04)', async () => {
    const { t, citizen } = await setup();
    const when = Date.UTC(2026, 0, 5);
    const id = await t.mutation(api.healthData.addHealthData, { token: citizen, type: 'symptom', data: { patientName: ' Asha ', age: '34', gender: 'F', evil: 'x' }, severity: 7, timestamp: when });
    const rec = await t.run((ctx) => ctx.db.get(id));
    expect(rec).toMatchObject({ timestamp: when, severity: 7, data: { patientName: 'Asha', age: 34, gender: 'F' } });
    expect((rec as any).data.evil).toBeUndefined();
  });

  test('editing keeps the timestamp unless a new one is sent, and validates (F6-07)', async () => {
    const { t, citizen } = await setup();
    const when = Date.UTC(2026, 0, 5);
    const id = await t.mutation(api.healthData.addHealthData, { token: citizen, type: 'vitals', data: vitals, timestamp: when });
    await t.mutation(api.healthData.updateHealthData, { token: citizen, id, data: { ...vitals, heartRate: 80 }, severity: 3, location: { latitude: 0, longitude: 0, address: 'Ward 4' } });
    expect(await t.run((ctx) => ctx.db.get(id))).toMatchObject({ timestamp: when, severity: 3, location: { address: 'Ward 4' }, data: { heartRate: 80 } });
    await expect(t.mutation(api.healthData.updateHealthData, { token: citizen, id, data: { ...vitals, heartRate: 999 } })).rejects.toThrow(/Heart rate/);
    await expect(t.mutation(api.healthData.updateHealthData, { token: citizen, id, data: vitals, severity: 99 })).rejects.toThrow(/Severity/);
    await t.mutation(api.healthData.updateHealthData, { token: citizen, id, data: vitals, timestamp: when + 1000 });
    expect(((await t.run((ctx) => ctx.db.get(id))) as any).timestamp).toBe(when + 1000);
  });
});

describe('alerts (F7-04, F7-05)', () => {
  const ok = { title: 'Boil water', message: 'Boil all drinking water', type: 'water_quality' as const, severity: 'high' as const, radius: 10 };

  test('broadcast rejects empty, whitespace, long and bad radius', async () => {
    const { t, hw1 } = await setup();
    const bad = [{ title: '' }, { title: '   ' }, { message: '  ' }, { title: 'x'.repeat(101) }, { message: 'x'.repeat(1001) }, { radius: 0 }, { radius: 101 }, { radius: 2.5 }];
    for (const patch of bad) {
      await expect(t.mutation(api.alerts.broadcastAlert, { token: hw1, ...ok, ...patch })).rejects.toThrow();
    }
    await expect(t.mutation(api.alerts.broadcastAlert, { token: hw1, ...ok, title: '  Boil water  ' })).resolves.toBeTruthy();
    expect((await t.query(api.alerts.getAllAlerts, {}))[0].title).toBe('Boil water');
  });

  test('update has the same rules, and only the creator or an admin may edit', async () => {
    const { t, hw1, hw2, admin } = await setup();
    const id = await t.mutation(api.alerts.broadcastAlert, { token: hw1, ...ok });
    await expect(t.mutation(api.alerts.updateAlert, { token: hw1, alertId: id, ...ok, title: ' ' })).rejects.toThrow(/Title/);
    await expect(t.mutation(api.alerts.updateAlert, { token: hw1, alertId: id, ...ok, radius: 5000 })).rejects.toThrow(/Radius/);
    await expect(t.mutation(api.alerts.updateAlert, { token: hw2, alertId: id, ...ok, title: 'Hijacked' })).rejects.toThrow(/Unauthorized/);
    await expect(t.mutation(api.alerts.updateAlert, { token: hw1, alertId: id, ...ok, title: 'Edited' })).resolves.toBeTruthy();
    await expect(t.mutation(api.alerts.updateAlert, { token: admin, alertId: id, ...ok, title: 'Admin edit' })).resolves.toBeTruthy();
    const adminAlert = await t.mutation(api.alerts.broadcastAlert, { token: admin, ...ok });
    await expect(t.mutation(api.alerts.updateAlert, { token: hw1, alertId: adminAlert, ...ok, title: 'Nope' })).rejects.toThrow(/Unauthorized/);
  });
});

describe('onboarding and profile (F2-01, F10-04)', () => {
  const good = {
    dateOfBirth: '1990-05-01', gender: 'Female', location: { latitude: 10, longitude: 76 },
    bloodGroup: 'O+', medicalConditions: ['Asthma'], occupation: 'Teacher',
  };

  test('completeOnboarding rejects bad values and allows re-submission', async () => {
    const { t, citizen } = await setup();
    const bad = [
      { dateOfBirth: '2999-01-01' }, { dateOfBirth: '1850-01-01' }, { dateOfBirth: 'x' }, { gender: 'robot' }, { bloodGroup: 'Z+' },
      { occupation: 'x'.repeat(101) }, { medicalConditions: Array(13).fill('a') }, { location: { latitude: 95, longitude: 0 } },
    ];
    for (const patch of bad) {
      await expect(t.mutation(api.users.completeOnboarding, { token: citizen, ...good, ...patch })).rejects.toThrow();
    }
    await t.mutation(api.users.completeOnboarding, { token: citizen, ...good });
    await t.mutation(api.users.completeOnboarding, { token: citizen, ...good, occupation: 'Farmer' });
    expect((await t.query(api.users.getSelf, { token: citizen }))).toMatchObject({ occupation: 'Farmer', onboardingCompleted: true });
  });

  test('updateProfile saves a valid phone and rejects a bad one', async () => {
    const { t, citizen } = await setup();
    await t.mutation(api.users.updateProfile, { token: citizen, phone: ' +91 98765-43210 ' });
    expect((await t.query(api.users.getSelf, { token: citizen }))).toMatchObject({ phone: '+91 98765-43210' });
    for (const phone of ['abcdefg', '123', '1'.repeat(21), '5'.repeat(5000)]) {
      await expect(t.mutation(api.users.updateProfile, { token: citizen, phone })).rejects.toThrow(/Phone/);
    }
  });
});
