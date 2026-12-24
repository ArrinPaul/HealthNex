import { NextRequest } from 'next/server';
import { privateJsonResponse } from '@/lib/apiResponse';
import bcrypt from 'bcryptjs';
import { JWTService } from '@/lib/jwt';
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { checkSharedRateLimit } from '@/lib/rateLimitShared';
import { validatePassword } from '@/lib/passwordValidation';
import { ROLES } from '../../../../../convex/roles';

const REQUESTABLE_ROLES = [ROLES.PUBLIC_USER, ROLES.HEALTH_WORKER];

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const isValidUrl = convexUrl && (convexUrl.startsWith('http://') || convexUrl.startsWith('https://'));
const convex = new ConvexHttpClient(isValidUrl ? convexUrl : 'https://placeholder.convex.cloud');

export async function POST(request: NextRequest) {
  try {
    const clientIp = getClientIp(request);
    let rateLimitResult = checkRateLimit(`register:${clientIp}`, 3, 60000);
    if (rateLimitResult.allowed) rateLimitResult = { remaining: 0, ...(await checkSharedRateLimit(`register:${clientIp}`, 3, 60000)) };

    if (!rateLimitResult.allowed) {
      return privateJsonResponse(
        { error: 'Too many registration attempts. Please try again later.' },
        { 
          status: 429,
          headers: {
            'X-RateLimit-Limit': '3',
            'X-RateLimit-Remaining': '0',
            'Retry-After': String(Math.ceil(rateLimitResult.retryAfterMs / 1000)),
          }
        }
      );
    }

    const { email, password, name, role, location, verificationDoc } = await request.json();

    if (!email || !password || !name) {
      return privateJsonResponse(
        { error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    if (typeof email !== 'string' || typeof password !== 'string' || typeof name !== 'string'
        || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254 || name.length > 100) {
      return privateJsonResponse({ error: 'Invalid email or name' }, { status: 400 });
    }

    if (!validatePassword(password).isValid) {
      return privateJsonResponse(
        { error: 'Password does not meet the strength requirements' },
        { status: 400 }
      );
    }

    const salt = await bcrypt.genSalt(12);
    const hashedPassword = await bcrypt.hash(password, salt);

    const requestedRole = REQUESTABLE_ROLES.includes(role) ? role : ROLES.PUBLIC_USER;

    let userId;
    try {
      userId = await convex.mutation(api.users.createUser, {
        serverSecret: process.env.SERVER_API_SECRET ?? '',
        email,
        name,
        passwordHash: hashedPassword,
        role: requestedRole,
        verificationDocUrl: verificationDoc,
      });
    } catch (dbError: any) {
      // Never pass backend text through: it carries request ids and internals.
      const exists = /already exists/i.test(String(dbError?.message));
      return privateJsonResponse(
        { error: exists ? 'An account with this email already exists. Try signing in instead.' : 'Could not create the account. Please try again.' },
        { status: exists ? 409 : 400 }
      );
    }

    // The account's actual role always starts at public-user — a health-worker
    // request only takes effect once an admin approves it (see users.verifyUser).
    const assignedRole = ROLES.PUBLIC_USER;

    const token = JWTService.generateToken({
      userId,
      email,
      role: assignedRole
    });

    const response = privateJsonResponse({
      success: true,
      token: JWTService.generateToken({ userId, email, role: assignedRole }, '15m'),
      user: {
        id: userId,
        email,
        name,
        role: assignedRole,
        requestedRole,
        location: location || 'Unknown',
        verificationStatus: requestedRole === ROLES.HEALTH_WORKER ? 'pending' : 'none',
        onboardingCompleted: false,
      }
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
    return privateJsonResponse(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
