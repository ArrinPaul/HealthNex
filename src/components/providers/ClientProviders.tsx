"use client";

import { Suspense, useEffect } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';

import { SettingsProvider } from '@/contexts/SettingsContext';

import { ConvexClientProvider } from './ConvexProvider';
import AppLayout from '../layout/AppLayout';
import { Toaster } from "@/components/ui/sonner";
import LegalDialog from '@/components/legal/LegalDialog';
import CookieNotice from '@/components/legal/CookieNotice';
import '@/lib/i18n';

export default function ClientProviders({ children }: { children: any }) {
  useEffect(() => {
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator && process.env.NODE_ENV === 'production') {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          if (process.env.NODE_ENV !== 'production') {
            console.log('[PWA] Service Worker registered:', reg.scope);
          }
        })
        .catch((err) => {
          console.error('[PWA] Service Worker registration failed:', err);
        });
    }
  }, []);

  return (
    <ConvexClientProvider>
      <SettingsProvider>
        <AuthProvider>
          <AppLayout>
            {children}
          </AppLayout>
          <Suspense fallback={null}><LegalDialog /></Suspense>
          <CookieNotice />
          <Toaster position="bottom-right" offset="calc(var(--cookie-h, 0px) + 16px)" mobileOffset="calc(var(--cookie-h, 0px) + 16px)" richColors closeButton />
        </AuthProvider>
      </SettingsProvider>
    </ConvexClientProvider>
  );
}
