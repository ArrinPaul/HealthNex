import { describe, it, expect } from 'vitest';
import { parsePlace } from './parsePlace';

describe('parsePlace', () => {
  it('treats names with commas as names', () => {
    expect(parsePlace(' Mumbai, India ')).toEqual({ kind: 'name', name: 'Mumbai, India' });
    expect(parsePlace('Pune, Maharashtra')).toEqual({ kind: 'name', name: 'Pune, Maharashtra' });
    expect(parsePlace('28.6,')).toEqual({ kind: 'name', name: '28.6,' });
  });
  it('parses exactly two numbers', () => {
    expect(parsePlace('14.4673,78.8242')).toEqual({ kind: 'coords', lat: 14.4673, lng: 78.8242 });
    expect(parsePlace('14.4 78.8')).toEqual({ kind: 'coords', lat: 14.4, lng: 78.8 });
    expect(parsePlace('999, 999')).toEqual({ kind: 'badCoords' });
  });
  it('rejects empty', () => {
    expect(parsePlace('   ')).toEqual({ kind: 'empty' });
  });
});
