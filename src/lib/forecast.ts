// Validation of AI forecast JSON and the real-data input builder for the spread forecast.
export const FORECAST_UNAVAILABLE = 'The forecast could not be prepared. Try again later.';
export const FORECAST_NOT_ENOUGH = 'Not enough reported cases yet to forecast.';
export const MIN_FORECAST_RECORDS = 3;

const strList = (v: unknown, max = 10): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && x.trim() !== '').map((x) => x.trim().slice(0, 200)).slice(0, max) : [];

export interface Forecast {
  forecastSummary: string;
  highRiskAreas: string[];
  trends: { month: string; predictedIncidents: number }[];
}

/** Returns a safe forecast, or null when the AI answer has nothing usable. */
export function normalizeForecast(raw: unknown): Forecast | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const trends = (Array.isArray(r.trends) ? r.trends : [])
    .filter((t: any) => t && typeof t.month === 'string' && typeof t.predictedIncidents === 'number' && Number.isFinite(t.predictedIncidents))
    .map((t: any) => ({ month: t.month.slice(0, 20), predictedIncidents: Math.max(0, Math.round(t.predictedIncidents)) }))
    .slice(0, 12);
  const forecastSummary = typeof r.forecastSummary === 'string' ? r.forecastSummary.trim().slice(0, 1000) : '';
  if (!forecastSummary && trends.length === 0) return null;
  return { forecastSummary, highRiskAreas: strList(r.highRiskAreas), trends };
}

export interface Prediction {
  probability: number;
  peakWindow?: string;
  severity: 'low' | 'medium' | 'high';
  recommendations: string[];
  factors: Record<string, string | number>;
  disclaimer?: string;
}

export function normalizePrediction(raw: unknown): Prediction | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  if (typeof r.probability !== 'number' || !Number.isFinite(r.probability)) return null;
  const probability = Math.min(100, Math.max(0, Math.round(r.probability)));
  const severity: Prediction['severity'] =
    r.severity === 'low' || r.severity === 'medium' || r.severity === 'high' ? r.severity : probability >= 70 ? 'high' : probability >= 40 ? 'medium' : 'low';
  const factors: Record<string, string | number> = {};
  if (r.factors && typeof r.factors === 'object') {
    for (const [k, v] of Object.entries(r.factors).slice(0, 10)) {
      if (typeof v === 'string' || typeof v === 'number') factors[k.slice(0, 60)] = typeof v === 'string' ? v.slice(0, 120) : v;
    }
  }
  return {
    probability,
    peakWindow: typeof r.peakWindow === 'string' ? r.peakWindow.slice(0, 80) : undefined,
    severity,
    recommendations: strList(r.recommendations),
    factors,
    disclaimer: typeof r.disclaimer === 'string' ? r.disclaimer : undefined,
  };
}

interface OutbreakRow { disease: string; location: string; cases: number; timestamp: number }

/** Groups the last 30 days of real reports by place and disease. Null when there is too little data. */
export function buildForecastInput(rows: OutbreakRow[] | undefined, now = Date.now()) {
  const since = now - 30 * 24 * 60 * 60 * 1000;
  const recent = (rows ?? []).filter((o) => o.timestamp >= since && o.cases > 0);
  if (recent.length < MIN_FORECAST_RECORDS) return null;
  const groups = new Map<string, { location: string; disease: string; cases: number; reports: number }>();
  for (const o of recent) {
    const key = `${o.location}|${o.disease}`;
    const g = groups.get(key) ?? { location: o.location, disease: o.disease, cases: 0, reports: 0 };
    g.cases += o.cases;
    g.reports += 1;
    groups.set(key, g);
  }
  return { totalCases: [...groups.values()].reduce((n, g) => n + g.cases, 0), healthData: [...groups.values()] };
}
