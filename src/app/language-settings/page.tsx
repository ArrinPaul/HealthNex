"use client";

import { Check } from 'lucide-react';
import { LANGUAGES } from '@/lib/languages';
import { useSettings } from '@/contexts/SettingsContext';
import { PageHeader } from '@/components/ui/page-header';
import ProtectedRoute from '@/components/layout/ProtectedRoute';

export default function LanguageSettingsPage() {
  const { language, setLanguage } = useSettings();

  const choose = (code: string) => {
    setLanguage(code);
  };

  // Arrow keys move the selection (roving tabindex, same approach as the alert type radios).
  const onKeys = (e: React.KeyboardEvent<HTMLUListElement>) => {
    const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = LANGUAGES[(LANGUAGES.findIndex(l => l.code === language) + step + LANGUAGES.length) % LANGUAGES.length].code;
    choose(next);
    (e.currentTarget.querySelector(`[data-id="${next}"]`) as HTMLElement | null)?.focus();
  };

  return (
    <ProtectedRoute>
      <div className="max-w-3xl space-y-6">
        <PageHeader eyebrow="Preferences" title="Language" description="Choose the language for menus and labels. Some text may still appear in English in the languages marked “Partly translated”." />
        <ul className="divide-y divide-dashed divide-border border-y-2 border-border" role="radiogroup" aria-label="Language" onKeyDown={onKeys}>
          {LANGUAGES.map(l => (
            <li key={l.code}>
              <button
                role="radio"
                aria-checked={language === l.code}
                data-id={l.code}
                tabIndex={language === l.code ? 0 : -1}
                onClick={() => choose(l.code)}
                className="w-full flex items-center justify-between gap-3 min-h-11 py-4 text-left hover:bg-secondary/50 transition-colors px-2"
              >
                <span>
                  <span className="block text-base font-medium">{l.nativeName}</span>
                  <span className="block text-xs font-mono text-muted-foreground">{l.name}{l.partial ? ' · Partly translated' : ''}</span>
                </span>
                {language === l.code && <Check className="w-5 h-5 text-primary" aria-hidden />}
              </button>
            </li>
          ))}
        </ul>
      </div>
    </ProtectedRoute>
  );
}
