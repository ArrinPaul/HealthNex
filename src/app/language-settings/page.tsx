"use client";

import { Check } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useSettings } from '@/contexts/SettingsContext';
import ProtectedRoute from '@/components/layout/ProtectedRoute';

const languages = [
  { code: 'en', name: 'English', nativeName: 'English', beta: false },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', beta: false },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', beta: true },
  { code: 'as', name: 'Assamese', nativeName: 'অসমীয়া', beta: true },
];

export default function LanguageSettingsPage() {
  const { language, setLanguage } = useSettings();
  const { i18n } = useTranslation();

  const choose = (code: string) => {
    setLanguage(code);
    i18n.changeLanguage(code);
  };

  return (
    <ProtectedRoute>
      <div className="max-w-3xl space-y-6">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">Language</h1>
          <p className="text-sm text-muted-foreground mt-1">Choose the language for menus and labels. Some text may still appear in English in the languages marked “partly translated”.</p>
        </header>
        <ul className="divide-y border-y" role="radiogroup" aria-label="Language">
          {languages.map(l => (
            <li key={l.code}>
              <button
                role="radio"
                aria-checked={language === l.code}
                onClick={() => choose(l.code)}
                className="w-full flex items-center justify-between gap-3 py-4 text-left hover:bg-secondary/50 transition-colors px-2"
              >
                <span>
                  <span className="block text-base font-medium">{l.nativeName}</span>
                  <span className="block text-sm text-muted-foreground">{l.name}{l.beta ? ' · partly translated' : ''}</span>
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
