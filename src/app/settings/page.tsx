"use client";

import { useSettings } from '@/contexts/SettingsContext';
import { useTranslation } from 'react-i18next';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Sun, Moon } from 'lucide-react';
import Link from 'next/link';
import ProtectedRoute from '@/components/layout/ProtectedRoute';
import { LANGUAGES } from '@/lib/languages';

export default function SettingsPage() {
  const { 
    fontSize, 
    setFontSize, 
    highContrast, 
    setHighContrast, 
    language, 
    setLanguage,
    theme,
    setTheme
  } = useSettings();
  
  const { t } = useTranslation();

  return (
    <ProtectedRoute>
      <div className="max-w-3xl space-y-8">
        <header>
          <h1 className="text-2xl font-semibold tracking-tight">{t('settings')}</h1>
          <p className="text-sm text-muted-foreground mt-1">Look, text size and language. Changes apply straight away on this device.</p>
        </header>

        <section>
          <h2 className="text-base font-semibold pb-2 border-b">{t('display')}</h2>
          <div className="divide-y">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0"><p className="text-base font-medium">Theme</p><p className="text-sm text-muted-foreground">Light, dark or match your device</p></div>
            <div className="flex flex-wrap justify-end gap-2" role="group" aria-label="Theme">
              <Button size="sm" variant={theme === 'light' ? 'default' : 'outline'} aria-pressed={theme === 'light'} onClick={() => setTheme('light')}><Sun className="w-4 h-4" /> Light</Button>
              <Button size="sm" variant={theme === 'dark' ? 'default' : 'outline'} aria-pressed={theme === 'dark'} onClick={() => setTheme('dark')}><Moon className="w-4 h-4" /> Dark</Button>
              <Button size="sm" variant={theme === 'system' ? 'default' : 'outline'} aria-pressed={theme === 'system'} onClick={() => setTheme('system')}>System</Button>
            </div>
          </div>
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0"><p className="text-base font-medium">{t('textSize')}</p><p className="text-sm text-muted-foreground">Make text easier to read</p></div>
            <Select value={fontSize} onValueChange={(value: any) => setFontSize(value)}>
              <SelectTrigger className="w-36 h-10" aria-label="Text size"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="small">Small</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="large">Large</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0"><p className="text-base font-medium">{t('highContrast')}</p><p className="text-sm text-muted-foreground">Stronger colours and borders</p></div>
            <Switch id="highContrast" aria-label="High contrast" checked={highContrast} onCheckedChange={setHighContrast} />
          </div>
          </div>
        </section>

        <section>
          <h2 className="text-base font-semibold pb-2 border-b">{t('language')}</h2>
          <div className="divide-y">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0"><p className="text-base font-medium">{t('interfaceLanguage')}</p><p className="text-sm text-muted-foreground">Applies to menus and labels. <Link href="/language-settings" className="underline underline-offset-2 text-primary">More language options</Link></p></div>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger className="w-48 h-10" aria-label="Interface language"><SelectValue /></SelectTrigger>
              <SelectContent>
                {LANGUAGES.map(l => (
                  <SelectItem key={l.code} value={l.code}>{l.nativeName}{l.code === 'en' ? '' : ` (${l.name})`}{l.partial ? ' · Partly translated' : ''}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          </div>
        </section>

        <section>
          <h2 className="text-base font-semibold pb-2 border-b">Privacy</h2>
          <div className="divide-y">
          <div className="flex items-center justify-between gap-4 py-4">
            <div className="min-w-0"><p className="text-base font-medium">Privacy policy</p><p className="text-sm text-muted-foreground">What we collect and how long we keep it</p></div>
            <Button asChild variant="outline" size="sm"><Link href="?legal=privacy" scroll={false}>Read policy</Link></Button>
          </div>
          </div>
        </section>
      </div>
    </ProtectedRoute>
  );
}
