import { describe, it, expect } from 'vitest';
import { isEmergencyText, EMERGENCY_ADVICE } from './emergency';

describe('isEmergencyText', () => {
  it.each([
    'I have chest pain and cannot breathe',
    "I can’t breathe",
    'my father is unconscious',
    'severe bleeding from the leg',
    'snake bite on foot',
    'she had a seizure',
    'I think I will kill myself',
    'heavy bleeding in pregnancy',
    'मुझे सीने में दर्द है',
    'वह बेहोश हो गया',
  ])('flags %s', (t) => expect(isEmergencyText(t)).toBe(true));

  it.each(['How do I wash my hands?', 'Is boiled water safe?', 'I have a mild cough', '', null, undefined])(
    'does not flag %s',
    (t) => expect(isEmergencyText(t as string)).toBe(false)
  );

  it('advice mentions 108 and 112', () => {
    expect(EMERGENCY_ADVICE).toMatch(/108/);
    expect(EMERGENCY_ADVICE).toMatch(/112/);
  });
});
