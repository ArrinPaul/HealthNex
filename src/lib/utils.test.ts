import { describe, it, expect } from 'vitest'
import { cn } from './utils'

describe('cn utility', () => {
  it('merges tailwind classes correctly', () => {
    expect(cn('px-2 py-2', 'px-4')).toBe('py-2 px-4')
  })

  it('handles conditional classes', () => {
    expect(cn('px-2', true && 'py-2', false && 'm-2')).toBe('px-2 py-2')
  })
})

import { cleanTel } from './utils';
describe('cleanTel', () => {
  it('keeps digits and a leading +, first number only', () => {
    expect(cleanTel('+91 70457 89598')).toBe('+917045789598');
    expect(cleanTel('tel:+1;evil')).toBe('+1');
    expect(cleanTel('011-2345 6789; 98765')).toBe('01123456789');
  });
});
