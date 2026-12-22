import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { POST } from './app/api/predict/route';

const post = (ip: string, body: string) =>
  POST(new NextRequest('http://localhost:3000/api/predict', { method: 'POST', headers: { 'x-forwarded-for': ip }, body }));

describe('POST /api/predict guards (Phase 3)', () => {
  it('returns 400 for a malformed body instead of a 500', async () => {
    expect((await post('10.20.0.1', 'not json')).status).toBe(400);
  });
  it('rate limits the paid AI call per IP', async () => {
    let last = 0;
    for (let i = 0; i < 11; i++) last = (await post('10.20.0.2', 'not json')).status;
    expect(last).toBe(429);
  });
});
