import { NextRequest } from 'next/server';
import { privateJsonResponse } from '@/lib/apiResponse';
import { JWTService } from '@/lib/jwt';
import { ConvexHttpClient } from "convex/browser";
import { api } from "../../../../../convex/_generated/api";
import { lookupCoordsFromLocation } from '@/lib/location-utils';
import { readJsonBody } from '@/lib/safeJson';
import { onboardingError, stripControl } from '../../../../../convex/lib/onboardingValidation';

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL;
const isValidUrl = convexUrl && (convexUrl.startsWith('http://') || convexUrl.startsWith('https://'));
const convex = new ConvexHttpClient(isValidUrl ? convexUrl : 'https://placeholder.convex.cloud');

export async function POST(request: NextRequest) {
  try {
    const token = JWTService.extractTokenFromRequest(request);

    if (!token) {
      return privateJsonResponse({ error: 'Unauthorized' }, { status: 401 });
    }

    const payload = JWTService.verifyToken(token);
    if (!payload) {
      return privateJsonResponse({ error: 'Invalid token' }, { status: 401 });
    }

    const parsed = await readJsonBody(request);
    if (parsed.error) return parsed.error;
    const body = parsed.data;
    const { state, district, address, latitude, longitude, dateOfBirth, gender, bloodGroup, medicalConditions, occupation } = body;

    if (!state || !dateOfBirth || !gender) {
      return privateJsonResponse({ error: 'State, date of birth, and gender are required' }, { status: 400 });
    }

    const invalid = onboardingError(body);
    if (invalid) return privateJsonResponse({ error: invalid }, { status: 400 });

    let lat = latitude || 0;
    let lng = longitude || 0;
    // If no browser coordinates, resolve from state/district
    if (!lat || !lng) {
      const resolved = lookupCoordsFromLocation(state, district);
      if (resolved) {
        lat = resolved.lat;
        lng = resolved.lng;
      }
    }

    const location = {
      latitude: lat,
      longitude: lng,
      address: stripControl(String(address || '')).slice(0, 200),
      state: stripControl(String(state || '')).slice(0, 100),
      district: stripControl(String(district || '')).slice(0, 100),
    };

    await convex.mutation(api.users.completeOnboarding, {
      token,
      dateOfBirth,
      gender: gender.trim(),
      location,
      bloodGroup: bloodGroup || '',
      medicalConditions: (medicalConditions || []).map(stripControl),
      occupation: stripControl(occupation || ''),
    });

    return privateJsonResponse({ success: true });

  } catch (error: any) {
    console.error('Onboarding error:', error);
    return privateJsonResponse(
      { error: 'Could not save your profile, please try again.' },
      { status: 500 }
    );
  }
}
