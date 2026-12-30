import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';

// The map popup is built as an HTML string from user-submitted report fields.
describe('DiseaseMap popup (stored XSS guard)', () => {
  const src = readFileSync('src/components/DiseaseMap.tsx', 'utf8');
  it('escapes location and disease before they reach bindPopup', () => {
    expect(src).toMatch(/bindPopup\(`[^`]*\$\{esc\(hotspot\.location\)\}/);
    expect(src).toMatch(/\$\{esc\(hotspot\.disease/);
    expect(src).not.toMatch(/bindPopup\(`[^`]*\$\{hotspot\.(location|disease)/);
  });
  it('caps marker size so a large cluster cannot cover the map', () => {
    expect(src).toMatch(/Math\.min\(44,/);
  });
});
