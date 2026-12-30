// Languages that have a file in public/locales. Hindi and Bengali cover only part of the text; missing keys fall back to English.
export const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', partial: false },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', partial: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', partial: true },
] as const;

export type LanguageCode = (typeof LANGUAGES)[number]['code'];

/** Any unknown or stale value (e.g. a saved "as") becomes English. */
export function normalizeLanguage(code: string | null | undefined): LanguageCode {
  return LANGUAGES.find((l) => l.code === code)?.code ?? 'en';
}
