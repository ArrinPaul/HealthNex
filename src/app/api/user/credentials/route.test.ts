// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { NextRequest } from 'next/server';
import { JWTService } from '@/lib/jwt';

const mockMutation = vi.fn();
vi.mock('convex/browser', () => ({ ConvexHttpClient: class { mutation = (...a: any[]) => mockMutation(...a); } }));
vi.mock('../../../../../convex/_generated/api', () => ({
  api: { users: { generateCredentialUploadUrl: 'url', attachVerificationDocument: 'attach' } },
}));

import { POST } from './route';

let n = 0;
const upload = (bytes: number[], type: string, name: string, extraHeaders: Record<string, string> = {}) => {
  const fd = new FormData();
  fd.append('file', new File([new Uint8Array(bytes)], name, { type }));
  const token = JWTService.generateToken({ userId: 'u1', email: 'a@b.co', role: 'health-worker' });
  return POST(new NextRequest('http://localhost:3000/api/user/credentials', {
    method: 'POST', body: fd,
    headers: { cookie: `auth-token=${token}`, 'x-forwarded-for': `10.7.0.${++n}`, ...extraHeaders },
  }));
};
const PNG = [0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0];
const PDF = [0x25, 0x50, 0x44, 0x46, 0x2d, 0x31];

describe('POST /api/user/credentials uploads (Phase 3)', () => {
  beforeEach(() => vi.resetAllMocks());

  it('rejects an oversized body from Content-Length before reading it', async () => {
    const res = await upload(PNG, 'image/png', 'a.png', { 'content-length': String(50 * 1024 * 1024) });
    expect(res.status).toBe(413);
    expect(mockMutation).not.toHaveBeenCalled();
  });

  it('rejects a PDF disguised as a PNG (declared type must match the real bytes)', async () => {
    const res = await upload(PDF, 'image/png', 'doc.png');
    expect(res.status).toBe(400);
    expect(mockMutation).not.toHaveBeenCalled();
  });

  it('does not leak backend error text when the upload URL cannot be issued', async () => {
    mockMutation.mockRejectedValue(new Error('[CONVEX M(users:generateCredentialUploadUrl)] internals'));
    const res = await upload(PNG, 'image/png', 'a.png');
    expect(res.status).toBe(403);
    expect(JSON.stringify(await res.json())).not.toContain('CONVEX');
  });
});
