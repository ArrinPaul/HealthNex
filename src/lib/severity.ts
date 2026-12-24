// One palette for severity on the dashboard map and list chips.
export const SEVERITY_HEX: Record<string, string> = {
  critical: '#dc2626',
  high: '#ea580c',
  medium: '#d97706',
  low: '#16a34a',
};
export const severityHex = (s: string) => SEVERITY_HEX[s] ?? SEVERITY_HEX.low;
export const SEVERITY_CHIP: Record<string, string> = {
  critical: 'bg-red-500/15 text-red-500',
  high: 'bg-orange-500/15 text-orange-500',
  medium: 'bg-amber-500/15 text-amber-500',
  low: 'bg-emerald-500/15 text-emerald-500',
};
