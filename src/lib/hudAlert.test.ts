import { describe, expect, test } from 'vitest';
import { pickAlert } from './hudAlert';

const a = (id: string, severity: string, createdAt: number) => ({ _id: id, title: id, message: 'm', severity, createdAt });

describe('pickAlert', () => {
  test('empty or missing list gives null', () => {
    expect(pickAlert([], [])).toBeNull();
    expect(pickAlert(undefined, [])).toBeNull();
  });
  test('most severe wins, then newest, and counts the rest', () => {
    const r = pickAlert([a('old-crit', 'critical', 1), a('new-crit', 'critical', 5), a('new-low', 'low', 9)], [])!;
    expect(r.alert._id).toBe('new-crit');
    expect(r.more).toBe(2);
  });
  test('dismissed ids are skipped; a new alert shows again', () => {
    expect(pickAlert([a('x', 'high', 1)], ['x'])).toBeNull();
    expect(pickAlert([a('x', 'high', 1), a('y', 'low', 2)], ['x'])!.alert._id).toBe('y');
  });
});
