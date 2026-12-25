import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { verifyJWT } from '../convex/lib/jwt';

// Routes that require authentication
const PROTECTED_ROUTES = [
  '/dashboard', 
  '/health-data', 
  '/community-reports', 
  '/water-quality', 
  '/settings', 
  '/profile', 
  '/alerts', 
  '/admin', 
  '/user-management',
  '/ai-features',
  '/education',
  '/vault',
  '/resources',
  '/language-settings',
  '/chatbot',
  '/symptom-checker',
  '/onboarding',
  '/pending-approval',
];

// API routes that require authentication
const PROTECTED_API_PREFIX = '/api/';
const PUBLIC_API_ROUTES = ['/api/auth/login', '/api/auth/register', '/api/health', '/api/ready', '/api/cron/scrape-diseases', '/api/support/ticket'];

// Staff-only API routes (admin and health-worker), same rule as the STAFF_ONLY_ROUTES pages.
const STAFF_ONLY_API = ['/api/water-quality', '/api/predict', '/api/health-forecast', '/api/ai/analyze-symptoms', '/api/ai/process-report'];

// One implementation of signature, expiry and issued-at checks, shared with Convex (it used to be copied here).
async function verifyToken(token: string): Promise<{ valid: boolean; payload?: any }> {
  const payload = await verifyJWT(token);
  return payload ? { valid: true, payload } : { valid: false };
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;

  if (request.method === 'TRACE' || request.method === 'CONNECT') {
    return new NextResponse(null, { status: 405, headers: { Allow: 'GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS' } });
  }

  // Routes that take file uploads keep their own, larger caps.
  const OWN_BODY_CAP = ['/api/ai/process-report', '/api/user/credentials', '/api/community-reports'];
  if (pathname.startsWith('/api/') && !OWN_BODY_CAP.some(r => pathname === r || pathname.startsWith(r + '/'))) {
    if (Number(request.headers.get('content-length') ?? 0) > 1024 * 1024) {
      return NextResponse.json({ error: 'Request body too large' }, { status: 413 });
    }
  }

  // CSRF Protection: Verify Origin/Referer for state-changing API requests
  if (pathname.startsWith('/api/') && ['POST', 'PUT', 'DELETE', 'PATCH'].includes(request.method)) {
    const origin = request.headers.get('origin');
    const referer = request.headers.get('referer');
    const host = request.headers.get('host');

    // Public API routes (login/register) don't need CSRF checks
    const isPublicApi = PUBLIC_API_ROUTES.some(route => pathname === route);
    if (!isPublicApi) {
      // Both headers missing = suspicious request (curl, Postman, etc.)
      if (!origin && !referer) {
        return NextResponse.json({ error: 'CSRF validation failed: missing Origin and Referer headers' }, { status: 403 });
      }

      // A malformed value (e.g. Origin: null from a sandboxed page) is a failed check, not a crash.
      const hostOf = (u: string) => { try { return new URL(u).host; } catch { return null; } };
      const sourceHost = origin ? hostOf(origin) : hostOf(referer!);
      if (sourceHost !== host) {
        return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
      }
    }
  }

  // A signed-in visitor has no reason to see the sign-in or sign-up forms.
  if ((pathname === '/login' || pathname === '/register') && token && (await verifyToken(token)).valid) {
    return NextResponse.redirect(new URL('/dashboard', request.url));
  }

  // 1. Handle Protected Frontend Routes
  if (PROTECTED_ROUTES.some(route => pathname.startsWith(route))) {
    const tokenResult = token ? await verifyToken(token) : { valid: false };
    if (!tokenResult.valid) {
      const url = new URL('/login', request.url);
      url.searchParams.set('callbackUrl', pathname);
      return NextResponse.redirect(url);
    }

    const userRole = tokenResult.payload?.role;

    // RBAC-01: Admin-only frontend routes
    const ADMIN_ONLY_ROUTES = ['/admin', '/user-management'];
    if (ADMIN_ONLY_ROUTES.some(route => pathname.startsWith(route))) {
      if (userRole !== 'admin') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }

    // RBAC-02: Health Worker + Admin frontend routes (Clinical/Telemetry)
    const STAFF_ONLY_ROUTES = ['/health-data', '/water-quality', '/ai-features', '/alerts'];
    if (STAFF_ONLY_ROUTES.some(route => pathname.startsWith(route))) {
      if (userRole !== 'admin' && userRole !== 'health-worker') {
        return NextResponse.redirect(new URL('/dashboard', request.url));
      }
    }
  }

  // 2. Handle Protected API Routes
  if (pathname.startsWith(PROTECTED_API_PREFIX)) {
    if (!PUBLIC_API_ROUTES.some(route => pathname === route)) {
      const tokenResult = token ? await verifyToken(token) : { valid: false };
      if (!tokenResult.valid) {
        return NextResponse.json(
          { error: 'Authentication required' },
          {
            status: 401,
            headers: {
              'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
              'Pragma': 'no-cache',
            }
          }
        );
      }

      const role = tokenResult.payload?.role;
      if (STAFF_ONLY_API.some(r => pathname === r || pathname.startsWith(r + '/')) && role !== 'admin' && role !== 'health-worker') {
        return NextResponse.json(
          { error: 'Forbidden: staff access required' },
          { status: 403, headers: { 'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate', 'Pragma': 'no-cache' } }
        );
      }

      // Admin-only API endpoints
      if (pathname.startsWith('/api/admin/')) {
        if (tokenResult.payload?.role !== 'admin') {
          return NextResponse.json(
            { error: 'Forbidden: Admin privilege required' },
            {
              status: 403,
              headers: {
                'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
                'Pragma': 'no-cache',
              }
            }
          );
        }
      }
    }
  }

  // Pages get a fresh nonce per request, so only scripts Next itself emits can run (no 'unsafe-inline' for scripts).
  if (pathname.startsWith('/api/')) return NextResponse.next();
  const nonce = btoa(crypto.randomUUID());
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${process.env.NODE_ENV === 'production' ? '' : " 'unsafe-eval'"}`,
    "style-src 'self' 'unsafe-inline' https:",
    "img-src 'self' https: data: blob:",
    "font-src 'self' https: data:",
    "connect-src 'self' https: wss:",
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-src https://www.youtube-nocookie.com https://www.youtube.com", // lesson videos
    "frame-ancestors 'none'",
  ].join('; ');
  const headers = new Headers(request.headers);
  headers.set('x-nonce', nonce);
  headers.set('Content-Security-Policy', csp);
  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', csp);
  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - locales (translation files)
     */
    '/((?!_next/static|_next/image|favicon.ico|locales).*)',
  ],
};