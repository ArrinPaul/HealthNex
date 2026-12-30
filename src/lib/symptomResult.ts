export function isSymptomResult(d: unknown): boolean {
  if (!d || typeof d !== 'object') return false;
  const r = d as Record<string, unknown>;
  return (
    typeof r.analysis === 'string' &&
    typeof r.urgency === 'string' &&
    (r.recommendations === undefined || (Array.isArray(r.recommendations) && r.recommendations.every((x) => typeof x === 'string'))) &&
    (r.possibleConditions === undefined || (Array.isArray(r.possibleConditions) && r.possibleConditions.every((x) => typeof x === 'string')))
  );
}

// '2026-07-30' -> 'Jul 30'; '2026-07' or 'Jul' -> 'Jul'; anything else is returned trimmed.
export function formatTrendLabel(raw: unknown): string {
  const s = String(raw ?? '').trim();
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(s);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (m && +m[2] >= 1 && +m[2] <= 12) return m[3] ? `${names[+m[2] - 1]} ${+m[3]}` : names[+m[2] - 1];
  const t = /^([A-Za-z]{3,9})\s*(\d{1,2})$/.exec(s);
  return t ? `${t[1]} ${t[2]}` : s;
}
