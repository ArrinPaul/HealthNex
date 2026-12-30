import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';

process.env.SUPPORT_TICKET_SECRET = 'test-secret';
const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({
  ConvexHttpClient: class {
    mutation = (...a: any[]) => mockMutation(...a);
  },
}));
vi.mock('../../../../../convex/_generated/api', () => ({ api: { support: { sendTicket: 'send' } } }));

import { POST } from './route';

const post = (body: unknown, ip: string) =>
  POST(new NextRequest('http://localhost:3000/api/support/ticket', {
    method: 'POST',
    headers: { 'x-real-ip': ip },
    body: JSON.stringify(body),
  }));
const good = { name: 'A', email: 'a@b.co', subject: 's', message: 'm' };

describe('POST /api/support/ticket rate limit (F11-02)', () => {
  it('invalid and server-failed posts do not use the allowance; the 429 says when to retry', async () => {
    const ip = '203.0.113.7';
    for (let i = 0; i < 15; i++) expect((await post({ name: '' }, ip)).status).toBe(400);
    mockMutation.mockRejectedValue(new Error('down'));
    for (let i = 0; i < 15; i++) expect((await post(good, ip)).status).toBe(500);
    mockMutation.mockResolvedValue('t1');
    for (let i = 0; i < 10; i++) expect((await post(good, ip)).status).toBe(201);
    const res = await post(good, ip);
    expect(res.status).toBe(429);
    expect((await res.json()).error).toMatch(/try again in \d+ minutes/);
  });
});
