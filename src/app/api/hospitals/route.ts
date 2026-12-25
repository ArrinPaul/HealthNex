import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, retryText } from '@/lib/rateLimit';

export const runtime = 'edge';

interface OverpassElement {
  type: string;
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function haversineDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function parseFacility(element: OverpassElement, userLat: number, userLng: number) {
  const tags = element.tags || {};
  const lat = element.lat || element.center?.lat || 0;
  const lng = element.lon || element.center?.lon || 0;
  const distance = haversineDistance(userLat, userLng, lat, lng);

  const name = tags.name || tags['name:en'] || tags['name:hi'] || 'Unknown Facility';
  const address = [tags['addr:street'], tags['addr:city'], tags['addr:state'], tags['addr:postcode']]
    .filter(Boolean)
    .join(', ') || tags.description || '';

  const phone = tags.phone || tags['contact:phone'] || tags['contact:mobile'] || '';
  const website = tags.website || tags['contact:website'] || '';
  const openingHours = tags.opening_hours || '';

  const facilityType = tags.amenity === 'hospital'
    ? (tags.healthcare === 'hospital' || !tags.healthcare ? 'hospital' :
       tags.healthcare === 'clinic' ? 'clinic' :
       tags.healthcare === 'centre' ? 'health_center' : 'hospital')
    : tags.amenity === 'pharmacy' ? 'pharmacy'
    : tags.healthcare === 'laboratory' ? 'laboratory'
    : 'hospital';

  const specialties: string[] = [];
  if (tags.healthcare_specialty) {
    specialties.push(...tags.healthcare_specialty.split(';').map(s => s.trim()));
  }
  if (tags.emergency === 'yes') specialties.push('Emergency');
  if (tags['healthcare:speciality']) {
    specialties.push(...tags['healthcare:speciality'].split(';').map(s => s.trim()));
  }

  return {
    id: `${element.type}/${element.id}`,
    name,
    type: facilityType,
    address,
    phone,
    website,
    lat,
    lng,
    distance: Math.round(distance * 100) / 100,
    openingHours,
    specialties,
    operator: tags.operator || tags.network || '',
    beds: tags.beds ? parseInt(tags.beds) : null,
  };
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const hospitalCache = new Map<string, { at: number; body: any }>();

export async function GET(request: NextRequest) {
  try {
    const limit = checkRateLimit(`hospitals:${getClientIp(request)}`, 60, 60000);
    if (!limit.allowed) {
      return NextResponse.json({ error: `Too many requests. Please try again in ${retryText(limit.retryAfterMs)}.` }, { status: 429 });
    }
    const { searchParams } = new URL(request.url);
    const latStr = searchParams.get('lat');
    const lngStr = searchParams.get('lng');
    if (!latStr?.trim() || !lngStr?.trim()) {
      return NextResponse.json({ error: 'lat and lng are required' }, { status: 400 });
    }
    // Number() rejects trailing junk such as "12abc", which parseFloat would accept.
    const lat = Number(latStr);
    const lng = Number(lngStr);
    const radius = Number(searchParams.get('radius') || '10');
    const type = searchParams.get('type') || 'all';
    if (!['all', 'hospital', 'pharmacy'].includes(type)) {
      return NextResponse.json({ error: 'type must be all, hospital or pharmacy' }, { status: 400 });
    }

    // Bad numbers or a huge radius would make the Overpass query cover the whole map.
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || !Number.isFinite(radius) || !(Math.abs(lat) <= 90) || !(Math.abs(lng) <= 180) || !(radius > 0) || radius > 50) {
      return NextResponse.json({ error: 'Invalid lat, lng or radius (radius must be 1-50 km)' }, { status: 400 });
    }

    // Overpass is a free shared service and fails now and then. Remember answers for a while, and serve the last
    // good one if every server is down. shortcut: per-instance memory, max 200 areas; use a shared cache if traffic grows.
    const cacheKey = `${lat.toFixed(3)},${lng.toFixed(3)},${radius},${type}`;
    const cached = hospitalCache.get(cacheKey);
    if (cached && Date.now() - cached.at < CACHE_TTL_MS) return NextResponse.json(cached.body);

    const latDelta = radius / 111;
    const lngDelta = radius / (111 * Math.cos((lat * Math.PI) / 180));
    const bbox = `${lat - latDelta},${lng - lngDelta},${lat + latDelta},${lng + lngDelta}`;

    const amenityFilter = type === 'pharmacy'
      ? '["amenity"="pharmacy"]'
      : type === 'hospital'
        ? '["amenity"="hospital"]'
        : '["amenity"~"hospital|pharmacy"]';

    const query = `
      [out:json][timeout:10];
      (
        node${amenityFilter}(${bbox});
        way${amenityFilter}(${bbox});
      );
      out center;
    `;

    const OVERPASS_ENDPOINTS = [
      'https://overpass-api.de/api/interpreter',
      'https://overpass.kumi.systems/api/interpreter',
      'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
    ];

    let response: Response | null = null;
    let lastError: string = '';

    for (const endpoint of OVERPASS_ENDPOINTS) {
      try {
        response = await fetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'HealthNex/1.0 (public health app)' },
          body: `data=${encodeURIComponent(query)}`,
          signal: AbortSignal.timeout(12000),
        });
        if (response.ok) break;
        lastError = `Overpass returned ${response.status}`;
        response = null;
      } catch (err: any) {
        lastError = err.message || 'fetch failed';
        response = null;
      }
    }

    if (!response || !response.ok) {
      if (cached) return NextResponse.json({ ...cached.body, meta: { ...cached.body.meta, stale: true } });
      throw new Error(`All Overpass endpoints failed: ${lastError}`);
    }

    const data = await response.json();
    const elements: OverpassElement[] = data.elements || [];

    const facilities = elements
      .filter(el => el.tags?.name || (el.lat || el.center?.lat))
      .map(el => parseFacility(el, lat, lng))
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 50);

    const body = {
      facilities,
      meta: {
        center: { lat, lng },
        radius,
        count: facilities.length,
        source: 'OpenStreetMap',
      },
    };
    if (hospitalCache.size >= 200) hospitalCache.delete(hospitalCache.keys().next().value as string);
    hospitalCache.set(cacheKey, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch (error: any) {
    console.error('Hospital API error:', error);
    // The map-data service is a free shared one that is sometimes down: say so, without internal text.
    return NextResponse.json(
      { error: 'Facility data is temporarily unavailable. Please try again in a minute.', facilities: [] },
      { status: 502 }
    );
  }
}
