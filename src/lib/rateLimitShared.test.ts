import { describe, it, expect, vi } from 'vitest';

const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({ ConvexHttpClient: class { mutation = (...a: any[]) => mockMutation(...a); } }));
vi.mock('../../convex/_generated/api', () => ({ api: { rateLimit: { consume: 'rate' } } }));

import { checkSharedRateLimit } from './rateLimitShared';

describe('checkSharedRateLimit (AUDIT #6)', () => {
  it('blocks when Convex says the shared limit is used up', async () => {
    mockMutation.mockResolvedValue({ allowed: false, retryAfterMs: 5000 });
    expect(await checkSharedRateLimit('k', 5, 60000)).toEqual({ allowed: false, retryAfterMs: 5000 });
  });
  it('allows (and logs) if Convex is down, so an outage cannot lock everyone out', async () => {
    mockMutation.mockRejectedValue(new Error('down'));
    expect((await checkSharedRateLimit('k', 5, 60000)).allowed).toBe(true);
  });
});
