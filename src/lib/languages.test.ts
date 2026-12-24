import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { normalizeLanguage, LANGUAGES } from './languages';
import { ChatbotMessageSchema } from './validations';

describe('language fallback', () => {
  it('keeps supported codes and falls back to English', () => {
    expect(normalizeLanguage('hi')).toBe('hi');
    expect(normalizeLanguage('as')).toBe('en');
    expect(normalizeLanguage(null)).toBe('en');
  });
  it('has a locale file for every offered language', () => {
    for (const l of LANGUAGES) expect(() => readFileSync(`public/locales/${l.code}/common.json`)).not.toThrow();
  });
  it('chatbot accepts any UI language value instead of returning 400', () => {
    expect(ChatbotMessageSchema.parse({ message: 'hi', language: 'as' }).language).toBe('en');
    expect(ChatbotMessageSchema.parse({ message: 'hi' }).language).toBe('en');
    expect(ChatbotMessageSchema.parse({ message: 'hi', language: 'bn' }).language).toBe('bn');
  });
});
