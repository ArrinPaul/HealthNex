import { describe, it, expect } from 'vitest';
import { validateAccountStep } from './registerValidation';

describe('validateAccountStep', () => {
  it('rejects empty and short names', () => {
    expect(validateAccountStep('', 'a@b.co')).toMatch(/name/i);
    expect(validateAccountStep(' A ', 'a@b.co')).toMatch(/name/i);
  });
  it('rejects bad emails', () => {
    expect(validateAccountStep('Asha', '')).toMatch(/email/i);
    expect(validateAccountStep('Asha', 'asha@x')).toMatch(/email/i);
  });
  it('accepts valid input', () => {
    expect(validateAccountStep('Asha', 'asha@example.org')).toBeNull();
  });
});
