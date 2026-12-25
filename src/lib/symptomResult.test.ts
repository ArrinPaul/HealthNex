import { describe, it, expect } from 'vitest';
import { isSymptomResult, formatTrendLabel } from './symptomResult';

describe('isSymptomResult', () => {
  it('accepts a good shape', () => {
    expect(isSymptomResult({ analysis: 'a', urgency: 'low', recommendations: ['x'] })).toBe(true);
  });
  it('rejects bad shapes', () => {
    expect(isSymptomResult(null)).toBe(false);
    expect(isSymptomResult({ analysis: 1, urgency: 'low' })).toBe(false);
    expect(isSymptomResult({ analysis: 'a', urgency: 'low', recommendations: 'x' })).toBe(false);
  });
});
describe('formatTrendLabel', () => {
  it('formats', () => {
    expect(formatTrendLabel('Jul30')).toBe('Jul 30');
    expect(formatTrendLabel('2026-07-30')).toBe('Jul 30');
    expect(formatTrendLabel('Aug')).toBe('Aug');
  });
});
