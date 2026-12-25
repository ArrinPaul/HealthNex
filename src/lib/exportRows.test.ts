import { describe, it, expect } from 'vitest';
import { exportRows, diseaseChips } from './exportRows';

const a = { disease: 'Zika', location: 'X', cases: 3, deaths: 1, severity: 'high', status: 'contained', timestamp: Date.UTC(2026, 0, 5) };
const b = { disease: 'Measles', location: 'Y', cases: 2, severity: 'low', timestamp: Date.UTC(2026, 1, 6) };

describe('export and chips', () => {
  it('uses readable columns for the rows it is given', () => {
    expect(exportRows([a])).toEqual([{ Disease: 'Zika', Location: 'X', Cases: 3, Deaths: 1, Severity: 'high', Status: 'Resolved', 'Reported on': '2026-01-05' }]);
    expect(exportRows([b])[0].Status).toBe('Open');
    expect(exportRows([])).toEqual([]);
  });
  it('builds disease chips from the data', () => {
    expect(diseaseChips([a, b, b])).toEqual(['all', 'Measles', 'Zika']);
  });
});
