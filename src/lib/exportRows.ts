// Rows for the dashboard export: only what the filters show, with readable column names.
export function exportRows(list: { disease: string; location: string; cases: number; deaths?: number; severity: string; status?: string; timestamp: number }[]) {
  return list.map(o => ({
    Disease: o.disease,
    Location: o.location,
    Cases: o.cases,
    Deaths: o.deaths ?? 0,
    Severity: o.severity,
    Status: o.status === 'contained' ? 'Resolved' : 'Open',
    'Reported on': new Date(o.timestamp).toISOString().slice(0, 10),
  }));
}

// Disease chips come from the data itself (plus All), most common first.
export function diseaseChips(list: { disease: string }[]): string[] {
  const n = new Map<string, number>();
  for (const o of list) n.set(o.disease, (n.get(o.disease) ?? 0) + 1);
  return ['all', ...[...n.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([d]) => d)];
}
