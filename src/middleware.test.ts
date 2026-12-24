import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NextRequest } from 'next/server';

process.env.JWT_SECRET = 'test-jwt-secret-key-for-middleware-tests-min32chars';

const { middleware } = await import('./middleware');
const { JWTService } = await import('./lib/jwt');

describe('Middleware Route Protection & Access Control (ROUTE-01, ROUTE-02)', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv, JWT_SECRET: 'test-jwt-secret-key-for-middleware-tests-min32chars' };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  const createRequest = (path: string, token?: string) => {
    const url = `http://localhost:3000${path}`;
    const headers = new Headers();
    if (token) {
      headers.set('cookie', `auth-token=${token}`);
    }
    return new NextRequest(url, { headers });
  };

  describe('Public Informational Pages (ROUTE-01)', () => {
    const publicPages = [
      '/',
      '/surveillance',
      '/neural-engine',
      '/documentation',
      '/privacy',
      '/privacy-code',
      '/mission-state',
      '/organization',
      '/help',
    ];

    publicPages.forEach((path) => {
      it(`allows unauthenticated access to ${path} without redirect`, async () => {
        const req = createRequest(path);
        const res = await middleware(req);

        // Should NOT redirect to /login
        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
      });
    });
  });

  describe('Protected Application Pages (ROUTE-02)', () => {
    const protectedPages = [
      '/dashboard',
      '/profile',
      '/settings',
      '/admin',
      '/admin/audit-logs',
      '/user-management',
      '/community-reports',
      '/health-data',
      '/water-quality',
      '/ai-features',
      '/vault',
      '/resources',
    ];

    protectedPages.forEach((path) => {
      it(`redirects unauthenticated visitor from ${path} to /login with callbackUrl`, async () => {
        const req = createRequest(path);
        const res = await middleware(req);

        expect(res.status).toBe(307); // Next.js NextResponse.redirect default status
        const location = res.headers.get('location');
        expect(location).toContain('/login');
        expect(location).toContain(`callbackUrl=${encodeURIComponent(path)}`);
      });

      it(`redirects visitor with invalid/expired token from ${path} to /login`, async () => {
        const req = createRequest(path, 'invalid.jwt.token');
        const res = await middleware(req);

        expect(res.status).toBe(307);
        const location = res.headers.get('location');
        expect(location).toContain('/login');
      });

      it(`allows visitor with valid JWT token to access ${path}`, async () => {
        const validToken = JWTService.generateToken({
          userId: 'user-123',
          email: 'user@example.com',
          role: 'admin',
        });

        const req = createRequest(path, validToken);
        const res = await middleware(req);

        expect(res.status).toBe(200);
        expect(res.headers.get('location')).toBeNull();
      });
    });
  });
  describe('Role-Based Edge Middleware Protection (RBAC-EDGE)', () => {
    it('redirects non-admin visitors away from /admin to /dashboard', async () => {
      const publicUserToken = JWTService.generateToken({
        userId: 'user-pub',
        email: 'public@example.com',
        role: 'public-user',
      });
      const req = createRequest('/admin', publicUserToken);
      const res = await middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard');
    });

    it('redirects health-worker visitors away from /user-management to /dashboard', async () => {
      const hwToken = JWTService.generateToken({
        userId: 'user-hw',
        email: 'hw@example.com',
        role: 'health-worker',
      });
      const req = createRequest('/user-management', hwToken);
      const res = await middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard');
    });

    it('redirects public users away from clinical telemetry (/health-data) to /dashboard', async () => {
      const pubToken = JWTService.generateToken({
        userId: 'user-pub',
        email: 'public@example.com',
        role: 'public-user',
      });
      const req = createRequest('/health-data', pubToken);
      const res = await middleware(req);
      expect(res.status).toBe(307);
      expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard');
    });

    it('allows health-worker to access clinical telemetry (/health-data and /water-quality)', async () => {
      const hwToken = JWTService.generateToken({
        userId: 'user-hw',
        email: 'hw@example.com',
        role: 'health-worker',
      });
      const req = createRequest('/health-data', hwToken);
      const res = await middleware(req);
      expect(res.status).toBe(200);
    });

    it('blocks non-admin users from calling /api/admin/* endpoints with 403 Forbidden', async () => {
      const pubToken = JWTService.generateToken({
        userId: 'user-pub',
        email: 'public@example.com',
        role: 'public-user',
      });
      const req = createRequest('/api/admin/users', pubToken);
      const res = await middleware(req);
      expect(res.status).toBe(403);
      const json = await res.json();
      expect(json.error).toContain('Forbidden');
    });
  });
  describe('Sign-in pages for signed-in visitors (F1-08)', () => {
    it('sends a signed-in user from /login and /register to /dashboard, but lets a signed-out user in', async () => {
      const token = JWTService.generateToken({ userId: 'u1', email: 'a@example.com', role: 'public-user' });
      for (const path of ['/login', '/register']) {
        const res = await middleware(createRequest(path, token));
        expect(res.status).toBe(307);
        expect(res.headers.get('location')).toBe('http://localhost:3000/dashboard');
        expect((await middleware(createRequest(path))).status).toBe(200);
      }
    });
    it('a garbage cookie does not redirect (the form must stay reachable)', async () => {
      expect((await middleware(createRequest('/login', 'not.a.token'))).status).toBe(200);
    });
  });

  describe('Staff-only API routes (F8-01, F9-02, F5-02, F9-06)', () => {
    const tok = (role: string) => JWTService.generateToken({ userId: 'u-' + role, email: role + '@example.com', role: role as any });
    const paths = ['/api/water-quality', '/api/water-quality/analyze', '/api/predict', '/api/health-forecast', '/api/ai/analyze-symptoms', '/api/ai/process-report'];

    paths.forEach((path) => {
      it(`${path}: 403 for public-user, allowed for health-worker and admin`, async () => {
        expect((await middleware(createRequest(path, tok('public-user')))).status).toBe(403);
        expect((await middleware(createRequest(path, tok('health-worker')))).status).toBe(200);
        expect((await middleware(createRequest(path, tok('admin')))).status).toBe(200);
      });
    });

    it('/api/ai/symptom-checker now needs sign-in', async () => {
      expect((await middleware(createRequest('/api/ai/symptom-checker'))).status).toBe(401);
      expect((await middleware(createRequest('/api/ai/symptom-checker', tok('public-user')))).status).toBe(200);
    });
  });

  describe('Page CSP (F10-02)', () => {
    it('allows only YouTube for frames (lesson videos)', async () => {
      const csp = (await middleware(createRequest('/'))).headers.get('content-security-policy') ?? '';
      expect(csp).toContain('frame-src https://www.youtube-nocookie.com https://www.youtube.com');
      expect(csp).toContain("frame-ancestors 'none'");
    });
  });
});

describe('Middleware hardening (F13-04, F13-08, F13-10)', () => {
  it('answers TRACE and CONNECT with 405', async () => {
    for (const method of ['TRACE', 'CONNECT']) {
      // NextRequest refuses these methods, so hand the middleware a minimal stand-in.
      const res = await middleware({ method, nextUrl: new URL('http://localhost:3000/'), cookies: { get: () => undefined }, headers: new Headers() } as any);
      expect(res.status).toBe(405);
    }
  });
  it('rejects a body over 1 MB on API routes but not on upload routes', async () => {
    const big = { 'content-length': String(2 * 1024 * 1024), origin: 'http://localhost:3000', host: 'localhost:3000' };
    const post = (path: string) => middleware(new NextRequest(`http://localhost:3000${path}`, { method: 'POST', headers: big }));
    expect((await post('/api/user/profile')).status).toBe(413);
    expect((await post('/api/user/credentials')).status).not.toBe(413);
    expect((await post('/api/community-reports')).status).not.toBe(413);
  });
  it('sends signed-out visitors of the newly protected pages to /login', async () => {
    for (const p of ['/chatbot', '/symptom-checker', '/onboarding', '/pending-approval']) {
      const res = await middleware(new NextRequest(`http://localhost:3000${p}`));
      expect(res.headers.get('location')).toContain('/login?callbackUrl=');
    }
  });
});
