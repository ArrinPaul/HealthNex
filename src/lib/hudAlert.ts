export type HudAlert = { _id: string; title: string; message: string; severity: string; createdAt: number };

const RANK: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1 };

/** Most severe, then newest, of the alerts not dismissed. `more` = how many others are active. */
export function pickAlert(alerts: HudAlert[] | undefined | null, dismissed: string[]) {
  const open = (alerts ?? []).filter((a) => !dismissed.includes(a._id));
  if (open.length === 0) return null;
  const top = [...open].sort(
    (a, b) => (RANK[b.severity] ?? 0) - (RANK[a.severity] ?? 0) || b.createdAt - a.createdAt,
  )[0];
  return { alert: top, more: open.length - 1 };
}

const KEY = 'healthnex.dismissedAlerts';

export function readDismissed(): string[] {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeDismissed(ids: string[]) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(ids));
  } catch {
    /* storage unavailable: dismissal lasts until reload */
  }
}
