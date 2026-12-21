import { describe, it, expect } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

const get = (qs: string) => GET(new NextRequest(`http://localhost:3000/api/weather?${qs}`));

describe('GET /api/weather input check (AUDIT #10)', () => {
  it('rejects non-numeric and out-of-range coordinates before any upstream call', async () => {
    for (const qs of ['lat=abc&lon=77', 'lat=12&lon=77%26appid%3Dx', 'lat=91&lon=77', 'lat=12&lon=181']) {
      expect((await get(qs)).status).toBe(400);
    }
  });
});
