import { NextResponse } from 'next/server';

export const MAX_JSON_BYTES = 100 * 1024;

// Reads a JSON object body with a size cap; never throws and never echoes parser text.
export async function readJsonBody(
  request: Request,
  maxBytes: number = MAX_JSON_BYTES
): Promise<{ data: any; error?: undefined } | { data?: undefined; error: NextResponse }> {
  const tooBig = () => ({ error: NextResponse.json({ error: 'Request is too large.' }, { status: 413 }) });
  if (Number(request.headers.get('content-length')) > maxBytes) return tooBig();
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { error: NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) };
  }
  if (text.length > maxBytes) return tooBig();
  try {
    const data = JSON.parse(text);
    if (data && typeof data === 'object') return { data };
  } catch {}
  return { error: NextResponse.json({ error: 'Invalid request.' }, { status: 400 }) };
}
