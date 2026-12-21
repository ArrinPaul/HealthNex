import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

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
];

// API routes that require authentication
const PROTECTED_API_PREFIX = '/api/';
const PUBLIC_API_ROUTES = ['/api/auth/login', '/api/auth/register', '/api/health', '/api/ready', '/api/cron/scrape-diseases', '/api/ai/symptom-checker'];

const JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET) {
  console.error('FATAL: JWT_SECRET environment variable is not set');
}

function base64UrlDecodeToString(value: string): string {
  const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
  const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
  return atob(padded);
}

function base64UrlDecodeToBytes(value: string): ArrayBuffer {
  const decoded = base64UrlDecodeToString(value);
  const bytes = new Uint8Array(decoded.length);
  for (let i = 0; i < decoded.length; i += 1) {
    bytes[i] = decoded.charCodeAt(i);
  }
  return bytes.buffer;
}

async function verifyToken(token: string): Promise<{ valid: boolean; payload?: any }> {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return { valid: false };

    const [headerPart, payloadPart, signaturePart] = parts;
    
    // Quick check on header algorithm
    const header = JSON.parse(base64UrlDecodeToString(headerPart));
    if (header.alg !== 'HS256') return { valid: false };

    // Verify signature
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(JWT_SECRET),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );

    const data = encoder.encode(`${headerPart}.${payloadPart}`);
    const signature = base64UrlDecodeToBytes(signaturePart);
    
    const isValidSignature = await crypto.subtle.verify(
      'HMAC',
      key,
      signature,
      data
    );
    
    if (!isValidSignature) return { valid: false };

    // Check expiration
    const payload = JSON.parse(base64UrlDecodeToString(payloadPart));
    const now = Math.floor(Date.now() / 1000);
    if (payload.exp && payload.exp < now) return { valid: false };

    return { valid: true, payload };
  } catch (error) {
    console.error('Middleware token verification error:', error);
    return { valid: false };
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get('auth-token')?.value;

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

      if (origin) {
        const originHost = new URL(origin).host;
        if (originHost !== host) {
          return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
        }
      } else if (referer) {
        const refererHost = new URL(referer).host;
        if (refererHost !== host) {
          return NextResponse.json({ error: 'CSRF validation failed' }, { status: 403 });
        }
      }
    }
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

  return NextResponse.next();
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