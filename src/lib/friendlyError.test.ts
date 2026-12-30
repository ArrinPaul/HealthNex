import { describe, it, expect } from 'vitest';
import { friendlyError } from './friendlyError';

describe('friendlyError', () => {
  it('extracts deliberate validation messages', () => {
    const raw = '[CONVEX M(healthData:addHealthData)] [Request ID: abc] Server Error\nUncaught Error: Heart rate must be between 20 and 250 bpm\n    at handler (../convex/healthData.ts:30:2)';
    expect(friendlyError(new Error(raw))).toBe('Heart rate must be between 20 and 250 bpm');
  });
  it('hides everything else', () => {
    expect(friendlyError(new Error('[CONVEX M(x)] Server Error'))).toBe('Could not save, please try again');
    expect(friendlyError(new Error('Uncaught Error: failed at /var/app/convex/x.ts'))).toBe('Could not save, please try again');
    expect(friendlyError(undefined)).toBe('Could not save, please try again');
  });
});
