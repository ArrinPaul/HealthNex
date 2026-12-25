import { NextRequest } from 'next/server';
import { JWTService } from '@/lib/jwt';
import { ConvexHttpClient } from 'convex/browser';
import { api } from '../../../../../convex/_generated/api';
import { validatePassword } from '@/lib/passwordValidation';
import { checkRateLimit, getClientIp } from '@/lib/rateLimit';
import { checkSharedRateLimit } from '@/lib/rateLimitShared';
import { privateJsonResponse } from '@/lib/apiResponse';
import { phoneError } from '../../../../../convex/lib/onboardingValidation';

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const isValidUrl = convexUrl && (convexUrl.startsWith('http://') || convexUrl.startsWith('https://'));
const convex = new ConvexHttpClient(isValidUrl ? convexUrl : 'https://placeholder.convex.cloud');

export async function PATCH(request: NextRequest) {
  try {
    const clientIp = getClientIp(request);
    const rateLimit = checkRateLimit(`profile-update:${clientIp}`, 10, 60000);
    if (!rateLimit.allowed) {
      return privateJsonResponse({ error: 'Too many profile update requests. Please wait a moment.' }, { status: 429 });
    }

    const token = JWTService.extractTokenFromRequest(request);
    if (!token) {
      return privateJsonResponse({ error: 'Unauthorized: Authentication required.' }, { status: 401 });
    }

    const payload = JWTService.verifyToken(token);
    if (!payload) {
      return privateJsonResponse({ error: 'Invalid or expired session token.' }, { status: 401 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return privateJsonResponse({ error: 'Invalid request payload.' }, { status: 400 });
    }

    const { name, location, phone, newPassword, currentPassword } = body;

    // Validate name if provided
    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim()) {
        return privateJsonResponse({ error: 'Full name cannot be empty.' }, { status: 400 });
      }
      if (name.trim().length > 100) {
        return privateJsonResponse({ error: 'Full name must be under 100 characters.' }, { status: 400 });
      }
    }

    // Validate location if provided
    if (location !== undefined) {
      if (typeof location !== 'string') {
        return privateJsonResponse({ error: 'Location must be a string.' }, { status: 400 });
      }
      if (location.trim().length > 200) {
        return privateJsonResponse({ error: 'Location must be under 200 characters.' }, { status: 400 });
      }
    }

    if (phone !== undefined) {
      const bad = typeof phone !== 'string' ? 'Phone number must be text.' : phone.trim() && phoneError(phone.trim());
      if (bad) return privateJsonResponse({ error: bad }, { status: 400 });
    }

    let sessionToken = token;
    let passwordChanged = false;
    if (newPassword !== undefined) {
      if (typeof newPassword !== 'string' || !newPassword || typeof currentPassword !== 'string' || !currentPassword) {
        return privateJsonResponse({ error: 'Your current and new password are both required.' }, { status: 400 });
      }
      const { isValid, requirements } = validatePassword(newPassword);
      if (!isValid) {
        const unmet = requirements.filter(r => !r.met).map(r => r.label);
        return privateJsonResponse({ error: unmet[0] || 'Password does not meet complexity requirements.' }, { status: 400 });
      }
      // Stops guessing the current password with a stolen session.
      const shared = await checkSharedRateLimit(`pwchange:${payload.userId}`, 5, 15 * 60000);
      if (!shared.allowed) {
        return privateJsonResponse({ error: 'Too many password attempts. Try again later.' }, { status: 429 });
      }
      try {
        await convex.action(api.users.changePassword, {
          serverSecret: process.env.SERVER_API_SECRET ?? '',
          token, currentPassword, newPassword,
        });
      } catch (e: any) {
        const wrong = String(e?.message).includes('Current password is incorrect');
        return privateJsonResponse({ error: wrong ? 'Current password is incorrect.' : 'Could not change password.' }, { status: wrong ? 403 : 500 });
      }
      // The change ended the old session: use a fresh token for the rest of this request.
      sessionToken = JWTService.generateToken({ userId: payload.userId, email: payload.email, role: payload.role });
      passwordChanged = true;
    }

    await convex.mutation(api.users.updateProfile, {
      token: sessionToken,
      name: name !== undefined ? name.trim() : undefined,
      locationAddress: location !== undefined ? location.trim() : undefined,
      phone: phone !== undefined ? phone.trim() : undefined,
    });

    const response = privateJsonResponse({
      success: true,
      message: 'Profile updated successfully.',
      reauth: passwordChanged,
    });
    // After a password change the browser's old session is dead; send the user to sign in again.
    if (passwordChanged) response.cookies.delete('auth-token');
    return response;

  } catch (error: any) {
    console.error('Profile update failed:', error);
    return privateJsonResponse(
      { error: 'Failed to update profile.' },
      { status: 500 }
    );
  }
}
