import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, getClientIp, retryText } from '@/lib/rateLimit';

// Nominatim's usage policy asks for a descriptive User-Agent and about 1 request a second,
// so calls go through here (signed-in only via middleware), rate limited and cached.
const cache = new Map<string, { at: number; body: { lat: number; lng: number; name: string } }>();
const TTL_MS = 24 * 60 * 60 * 1000;

// "Bengaluru, ..., Karnataka, 560001, India" -> "Bengaluru, Karnataka" (first part, then the state before the postcode and country).
function placeName(display: string): string {
  const parts = display.split(',').map(s => s.trim()).filter(Boolean);
  const rest = parts.slice(1, -1).filter(p => !/\d/.test(p));
  return rest.length ? `${parts[0]}, ${rest[rest.length - 1]}` : parts[0] || display;
}

export async function GET(request: NextRequest) {
  const limit = checkRateLimit(`geocode:${getClientIp(request)}`, 20, 60000);
  if (!limit.allowed) {
    return NextResponse.json({ error: `Too many searches. Please try again in ${retryText(limit.retryAfterMs)}.` }, { status: 429 });
  }
  const q = (new URL(request.url).searchParams.get('q') || '').replace(/[\u0000-\u001F\u007F]/g, ' ').trim();
  if (q.length < 2 || q.length > 100) {
    return NextResponse.json({ error: 'Type a place name of 2 to 100 characters.' }, { status: 400 });
  }
  const key = q.toLowerCase();
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return NextResponse.json(hit.body);

  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(q)}`, {
      headers: { 'User-Agent': 'HealthNex/1.0 (public health web app)', Accept: 'application/json' },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return NextResponse.json({ error: 'The place search is busy. Please try again in a minute.' }, { status: 502 });
    const data = await res.json();
    const first = Array.isArray(data) ? data[0] : null;
    const lat = parseFloat(first?.lat);
    const lng = parseFloat(first?.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return NextResponse.json({ error: 'We could not find that place.' }, { status: 404 });
    }
    const body = { lat, lng, name: placeName(String(first.display_name || q)) };
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), body });
    return NextResponse.json(body);
  } catch {
    return NextResponse.json({ error: 'The place search is unavailable. Please try again in a minute.' }, { status: 502 });
  }
}
