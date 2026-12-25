import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';

process.env.JWT_SECRET = 'test-jwt-secret-key-for-onboarding-route-tests-min32chars';

const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({
  ConvexHttpClient: class {
    mutation = (...a: any[]) => mockMutation(...a);
  },
}));
vi.mock('../../../../../convex/_generated/api', () => ({ api: { users: { completeOnboarding: 'completeOnboarding' } } }));

import { POST } from './route';
import { JWTService } from '@/lib/jwt';

const good = { state: 'Kerala', district: 'Kochi', dateOfBirth: '1990-05-01', gender: 'Female', bloodGroup: 'O+', medicalConditions: ['Asthma'], occupation: 'Teacher' };
const post = (body: any) => {
  const token = JWTService.generateToken({ userId: 'u1', email: 'a@b.co', role: 'public-user' });
  return POST(new NextRequest('http://localhost:3000/api/user/onboarding', { method: 'POST', body: JSON.stringify(body), headers: { cookie: `auth-token=${token}`, 'content-type': 'application/json' } }));
};

describe('POST /api/user/onboarding validation (F2-01)', () => {
  it('accepts a good payload', async () => {
    mockMutation.mockResolvedValue({ success: true });
    expect((await post(good)).status).toBe(200);
  });

  it.each([
    ['future date of birth', { dateOfBirth: '2999-01-01' }],
    ['date before 1900', { dateOfBirth: '1850-01-01' }],
    ['not a date', { dateOfBirth: 'banana' }],
    ['impossible date', { dateOfBirth: '2020-02-31' }],
    ['unknown gender', { gender: 'robot' }],
    ['bad blood group', { bloodGroup: 'Z+' }],
    ['latitude out of range', { latitude: 91, longitude: 10 }],
    ['longitude out of range', { latitude: 10, longitude: 181 }],
    ['occupation too long', { occupation: 'x'.repeat(101) }],
    ['conditions as a string', { medicalConditions: 'diabetes' }],
    ['too many conditions', { medicalConditions: Array(13).fill('a') }],
    ['condition too long', { medicalConditions: ['x'.repeat(41)] }],
  ])('returns a friendly 400 for %s', async (_n, patch) => {
    mockMutation.mockClear();
    const res = await post({ ...good, ...patch });
    expect(res.status).toBe(400);
    expect(typeof (await res.json()).error).toBe('string');
    expect(mockMutation).not.toHaveBeenCalled();
  });

  it('never leaks backend text on a failure', async () => {
    mockMutation.mockRejectedValue(new Error('[CONVEX M(users:completeOnboarding)] Request ID secret path'));
    const res = await post(good);
    expect(res.status).toBe(500);
    expect(JSON.stringify(await res.json())).not.toMatch(/CONVEX|Request ID/);
  });
});
