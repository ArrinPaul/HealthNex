import { describe, it, expect, vi } from 'vitest';

const countTokens = vi.fn().mockResolvedValue({ totalTokens: 1 });
vi.mock('@google/generative-ai', () => ({
  GoogleGenerativeAI: class { getGenerativeModel() { return { countTokens }; } },
}));

describe('GET /api/health (public) does not spend an AI call per request', () => {
  it('probes the AI provider once, then serves the cached status', async () => {
    process.env.GOOGLE_AI_API_KEY = 'real-looking-key';
    const { GET } = await import('./route');
    for (let i = 0; i < 5; i++) expect((await GET()).status).toBe(200);
    expect(countTokens).toHaveBeenCalledTimes(1);
  });
});
