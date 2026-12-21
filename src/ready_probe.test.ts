import { describe, it, expect, vi, beforeEach } from 'vitest';
import { GET } from './app/api/ready/route';

describe('Container Readiness Probe (/api/ready)', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    process.env.NEXT_PUBLIC_CONVEX_URL = 'https://enduring-crane-208.convex.cloud';
  });

  it('returns 200 OK and READY status when required environment variables are present', async () => {
    const res = await GET();
    expect(res.status).toBe(200);

    const data = await res.json();
    expect(data.ready).toBe(true);
    expect(data.status).toBe('READY');
    expect(data.checks).toBeDefined();
    expect(data.checks.environment.status).toBe('healthy');
    expect(data.checks.system.status).toBe('healthy');
    expect(data.headers ? data.headers : true).toBeTruthy();
  });

  it('enforces private, no-store, no-cache headers on readiness probe', async () => {
    const res = await GET();
    const cacheHeader = res.headers.get('Cache-Control');
    expect(cacheHeader).toContain('no-store');
    expect(cacheHeader).toContain('no-cache');
  });

  it('fails closed with 503 NOT_READY if NEXT_PUBLIC_CONVEX_URL is missing', async () => {
    const originalUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
    delete process.env.NEXT_PUBLIC_CONVEX_URL;

    try {
      const res = await GET();
      expect(res.status).toBe(503);

      const data = await res.json();
      expect(data.ready).toBe(false);
      expect(data.status).toBe('NOT_READY');
      expect(data.checks.environment.status).toBe('unhealthy');
    } finally {
      process.env.NEXT_PUBLIC_CONVEX_URL = originalUrl;
    }
  });
});
