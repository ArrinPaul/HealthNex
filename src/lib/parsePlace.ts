// "lat,lon" or "lat lon" (exactly two numbers) is coordinates; anything else is a place name.
export function parsePlace(input: string):
  | { kind: 'empty' }
  | { kind: 'coords'; lat: number; lng: number }
  | { kind: 'badCoords' }
  | { kind: 'name'; name: string } {
  const text = input.trim();
  if (!text) return { kind: 'empty' };
  const m = /^(-?\d+(?:\.\d+)?)\s*(?:,\s*|\s+)(-?\d+(?:\.\d+)?)$/.exec(text);
  if (!m) return { kind: 'name', name: text };
  const lat = Number(m[1]);
  const lng = Number(m[2]);
  return lat >= -90 && lat <= 90 && lng >= -180 && lng <= 180 ? { kind: 'coords', lat, lng } : { kind: 'badCoords' };
}
