import { describe, expect, test } from 'vitest';
import { waterRisk } from './waterRisk';

const w = (temperature: number, rainfall: number, humidity: number) => waterRisk({ temperature, rainfall, humidity });

describe('waterRisk', () => {
  test('heavy rain is High', () => expect(w(25, 2.5, 50).level).toBe('High'));
  test('light rain is Medium', () => expect(w(25, 0.5, 50).level).toBe('Medium'));
  test('hot and humid with no rain is Medium', () => expect(w(33, 0, 85).level).toBe('Medium'));
  test('hot but dry, or humid but cool, is Low', () => {
    expect(w(35, 0, 40).level).toBe('Low');
    expect(w(20, 0, 95).level).toBe('Low');
  });
  test('result never uses the word Safe', () => expect(JSON.stringify(w(25, 0, 50))).not.toMatch(/safe/i));
});
