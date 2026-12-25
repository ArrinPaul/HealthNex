"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';
import i18n from '@/lib/i18n';
import { normalizeLanguage } from '@/lib/languages';

interface SettingsContextType {
  fontSize: 'small' | 'medium' | 'large';
  setFontSize: (size: 'small' | 'medium' | 'large') => void;
  highContrast: boolean;
  setHighContrast: (enabled: boolean) => void;
  language: string;
  setLanguage: (lang: string) => void;
  theme: ThemeChoice;
  resolvedTheme: 'light' | 'dark';
  setTheme: (theme: ThemeChoice) => void;
}

export type ThemeChoice = 'light' | 'dark' | 'system';
const systemDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;
const applyTheme = (t: ThemeChoice) => {
  const dark = t === 'dark' || (t === 'system' && systemDark());
  document.documentElement.classList.toggle('dark', dark);
  return dark ? 'dark' : 'light';
};

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [highContrast, setHighContrast] = useState(false);
  const [language, setLanguage] = useState('en');
  const [theme, setTheme] = useState<ThemeChoice>('system');
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Load settings from localStorage (client-side only)
    if (typeof window !== 'undefined') {
      try {
        const storedFontSize = localStorage.getItem('fontSize') as 'small' | 'medium' | 'large' | null;
        const storedHighContrast = localStorage.getItem('highContrast') === 'true';
        const storedLanguage = localStorage.getItem('language');
        const storedTheme = localStorage.getItem('theme') as string | null;

        const initialFontSize = storedFontSize ?? 'medium';
        const initialContrast = storedHighContrast ? 'high' : 'normal';

        setFontSize(initialFontSize as 'small' | 'medium' | 'large');
        if (storedHighContrast) setHighContrast(true);

        if (typeof document !== 'undefined') {
          document.documentElement.dataset.fontSize = initialFontSize;
          document.documentElement.dataset.contrast = initialContrast;
        }
        const initialLanguage = normalizeLanguage(storedLanguage);
        setLanguage(initialLanguage);
        i18n.changeLanguage(initialLanguage);
        document.documentElement.lang = initialLanguage;
        const initialTheme: ThemeChoice = storedTheme === 'light' || storedTheme === 'dark' ? storedTheme : 'system';
        setTheme(initialTheme);
        setResolvedTheme(applyTheme(initialTheme));
      } catch (error) {
        console.error('Error loading settings from localStorage:', error);
      }
    }
  }, []);

  const handleSetFontSize = (size: 'small' | 'medium' | 'large') => {
    setFontSize(size);
    if (typeof window !== 'undefined') {
      localStorage.setItem('fontSize', size);
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.fontSize = size;
    }
  };

  const handleSetHighContrast = (enabled: boolean) => {
    setHighContrast(enabled);
    if (typeof window !== 'undefined') {
      localStorage.setItem('highContrast', enabled.toString());
    }
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.contrast = enabled ? 'high' : 'normal';
    }
  };

  const handleSetLanguage = (code: string) => {
    const lang = normalizeLanguage(code);
    setLanguage(lang);
    i18n.changeLanguage(lang);
    if (typeof document !== 'undefined') document.documentElement.lang = lang;
    if (typeof window !== 'undefined') {
      localStorage.setItem('language', lang);
    }
  };

  const handleSetTheme = (newTheme: ThemeChoice) => {
    setTheme(newTheme);
    try {
      localStorage.setItem('theme', newTheme);
    } catch (error) {
      console.error('Error saving theme:', error);
    }
    setResolvedTheme(applyTheme(newTheme));
  };

  // Follow the OS setting live while 'system' is chosen.
  useEffect(() => {
    if (theme !== 'system') return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setResolvedTheme(applyTheme('system'));
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [theme]);

  return (
    <SettingsContext.Provider value={{
      fontSize,
      setFontSize: handleSetFontSize,
      highContrast,
      setHighContrast: handleSetHighContrast,
      language,
      setLanguage: handleSetLanguage,
      theme,
      resolvedTheme,
      setTheme: handleSetTheme
    }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (context === undefined) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}