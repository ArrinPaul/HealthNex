import { NextRequest } from 'next/server';
import { privateJsonResponse } from '@/lib/apiResponse';
import { JWTService } from '@/lib/jwt';
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { checkSharedRateLimit } from '@/lib/rateLimitShared';

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const isValidUrl = convexUrl && (convexUrl.startsWith('http://') || convexUrl.startsWith('https://'));
const convex = new ConvexHttpClient(isValidUrl ? convexUrl : 'https://placeholder.convex.cloud');

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request);
    let rateLimitResult = checkRateLimit(`login:${clientIp}`, 5, 60000);
    if (rateLimitResult.allowed) rateLimitResult = { remaining: 0, ...(await checkSharedRateLimit(`login:${clientIp}`, 5, 60000)) };

    if (!rateLimitResult.allowed) {
      return privateJsonResponse(
        { error: 'Too many login attempts. Please try again later.' },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': '5',
            'X-RateLimit-Remaining': '0',
            'Retry-After': String(Math.ceil(rateLimitResult.retryAfterMs / 1000)),
          }
        }
      );
    }

    const { email, password } = await request.json();

    if (!email || !password) {
      return privateJsonResponse(
        { error: 'Email and password are required' },
        { status: 400 }
      );
    }

    // Per-account limit: stops guessing one account from many IPs.
    const perAccount = await checkSharedRateLimit(`login-email:${String(email).trim().toLowerCase()}`, 10, 15 * 60000);
    if (!perAccount.allowed) {
      return privateJsonResponse(
        { error: 'Too many login attempts. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(Math.ceil(perAccount.retryAfterMs / 1000)) } }
      );
    }

    // Password verification happens inside Convex
    const user = await convex.action(api.users.verifyCredentials, { serverSecret: process.env.SERVER_API_SECRET ?? '', email, password });

    if (!user) {
      return privateJsonResponse(
        { error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    if ('disabled' in user) {
      return privateJsonResponse(
        { error: 'This account has been disabled. Please contact an administrator.' },
        { status: 403 }
      );
    }

    const token = JWTService.generateToken({
      userId: user._id,
      email: user.email,
      role: user.role
    });

    await convex.mutation(api.users.updateLastLogin, { token });

    const response = privateJsonResponse({
      success: true,
      user: {
        id: user._id,
        email: user.email,
        name: user.name,
        role: user.role,
        requestedRole: user.requestedRole,
        verificationStatus: user.verificationStatus || 'none',
        onboardingCompleted: user.onboardingCompleted || false,
      },
      token: JWTService.generateToken({ userId: user._id, email: user.email, role: user.role }, '15m')
    });

    response.cookies.set({
      name: 'auth-token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 // matches the 1-day JWT
    });

    return response;

  } catch (error) {
    // Log the cause (never the request body, which holds the password) so an outage can be diagnosed.
    console.error('Login failed:', error instanceof Error ? error.message : error);
    return privateJsonResponse(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
