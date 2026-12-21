import { describe, it, expect, vi, beforeEach } from 'vitest';
import { JWTService } from './jwt';

const shared = vi.fn();
vi.mock('./rateLimitShared', () => ({ checkSharedRateLimit: (...a: any[]) => shared(...a) }));

import { checkAiLimit } from './aiLimit';

const req = (headers: Record<string, string>) => new Request('http://localhost/api/ai/x', { headers });

describe('checkAiLimit (AI cost guard)', () => {
  beforeEach(() => { shared.mockReset(); shared.mockResolvedValue({ allowed: true, retryAfterMs: 0 }); });

  it('keys the shared limits by user id from the cookie, per minute and per day', async () => {
    const t = JWTService.generateToken({ userId: 'user42', email: 'a@b.co', role: 'public-user' });
    expect((await checkAiLimit(req({ cookie: `a=1; auth-token=${t}`, 'x-forwarded-for': '1.1.1.1' }), 'ai-chat', 20)).allowed).toBe(true);
    expect(shared.mock.calls[0].slice(0, 3)).toEqual(['ai-chat:user42', 20, 60000]);
    expect(shared.mock.calls[1].slice(0, 3)).toEqual(['ai-day:user42', 300, 86400000]);
  });

  it('falls back to the IP when there is no valid session', async () => {
    await checkAiLimit(req({ 'x-forwarded-for': '9.9.9.9', authorization: 'Bearer not-a-token' }), 'ai-chat', 20);
    expect(shared.mock.calls[0][0]).toBe('ai-chat:9.9.9.9');
  });

  it('blocks when the daily cap is used up', async () => {
    shared.mockResolvedValueOnce({ allowed: true, retryAfterMs: 0 }).mockResolvedValueOnce({ allowed: false, retryAfterMs: 5000 });
    expect((await checkAiLimit(req({ 'x-forwarded-for': '2.2.2.2' }), 'ai-chat', 20)).allowed).toBe(false);
  });

  it('blocks on the per-instance limit without calling Convex', async () => {
    for (let i = 0; i < 3; i++) await checkAiLimit(req({ 'x-forwarded-for': '3.3.3.3' }), 'tiny', 3);
    shared.mockClear();
    expect((await checkAiLimit(req({ 'x-forwarded-for': '3.3.3.3' }), 'tiny', 3)).allowed).toBe(false);
    expect(shared).not.toHaveBeenCalled();
  });
});
