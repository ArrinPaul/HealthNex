import { describe, it, expect } from 'vitest';
import { normalizeForecast, normalizePrediction, buildForecastInput } from './forecast';

describe('normalizeForecast', () => {
  it('rejects unusable answers', () => {
    for (const bad of [null, 'x', {}, { trends: 'no' }, { highRiskAreas: ['a'] }]) expect(normalizeForecast(bad)).toBeNull();
  });
  it('fills missing parts and drops bad ones', () => {
    const f = normalizeForecast({ forecastSummary: 'ok', trends: [{ month: 'Jul', predictedIncidents: 3.6 }, { month: 1 }, null] });
    expect(f).toEqual({ forecastSummary: 'ok', highRiskAreas: [], trends: [{ month: 'Jul', predictedIncidents: 4 }] });
  });
});

describe('normalizePrediction', () => {
  it('needs a numeric probability', () => expect(normalizePrediction({ severity: 'high' })).toBeNull());
  it('clamps and fills', () => {
    const p = normalizePrediction({ probability: 140, recommendations: ['a', 3], factors: { x: 1, y: {} } })!;
    expect(p.probability).toBe(100);
    expect(p.severity).toBe('high');
    expect(p.recommendations).toEqual(['a']);
    expect(p.factors).toEqual({ x: 1 });
  });
});

describe('buildForecastInput', () => {
  const now = Date.UTC(2026, 5, 30);
  const row = (loc: string, cases: number, daysAgo: number) => ({ disease: 'Cholera', location: loc, cases, timestamp: now - daysAgo * 864e5 });
  it('is null with too few reports or only old ones', () => {
    expect(buildForecastInput([row('A', 2, 1)], now)).toBeNull();
    expect(buildForecastInput([row('A', 2, 40), row('A', 2, 41), row('A', 2, 42)], now)).toBeNull();
    expect(buildForecastInput(undefined, now)).toBeNull();
  });
  it('groups by location and disease over the last 30 days', () => {
    const r = buildForecastInput([row('A', 2, 1), row('A', 3, 2), row('B', 4, 3), row('B', 9, 60)], now)!;
    expect(r.totalCases).toBe(9);
    expect(r.healthData).toHaveLength(2);
    expect(r.healthData.find((g) => g.location === 'A')).toMatchObject({ cases: 5, reports: 2 });
  });
});
