import { describe, it, expect, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { GET } from './route';

const get = (qs: string) => GET(new NextRequest(`http://localhost:3000/api/hospitals?${qs}`));

describe('GET /api/hospitals input check (Phase 3)', () => {
  it('rejects NaN, out-of-range coordinates and huge radius before calling the map service', async () => {
    const spy = vi.spyOn(globalThis, 'fetch');
    for (const qs of ['lat=abc&lng=77', 'lat=95&lng=77', 'lat=20&lng=200', 'lat=20&lng=77&radius=100000', 'lat=20&lng=77&radius=-5', 'lat=20&lng=77&radius=abc', 'lat=20abc&lng=77', 'lat=&lng=77', 'lat=20&lng=77&type=zzz', '', 'lat=20']) {
      expect((await get(qs)).status).toBe(400);
    }
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});
