"use client";

import Navigation from './Navigation';
import { usePathname } from 'next/navigation';
import { useState } from 'react';

import GlobalHUDAlert from './GlobalHUDAlert';
import { useAuth } from '@/contexts/AuthContext';
import { useQuery } from 'convex/react';
import { api } from '../../../convex/_generated/api';
import SymptomCheckerModal from '../SymptomCheckerModal';

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const publicRoutes = [
    '/',
    '/login',
    '/register',
    '/surveillance',
    '/neural-engine',
    '/privacy-code',
    '/mission-state',
    '/help',
    '/documentation',
    '/organization',
    '/privacy',
    '/pending-approval',
    '/onboarding'
  ];
  
  const isPublicPage = publicRoutes.includes(pathname);

  const { user, token } = useAuth();
  // Skip the query entirely when there's no token — the backend rejects an empty
  // token and the thrown error would surface as a full-page failure.
  const statusQuery = useQuery(
    api.healthAssessments.getAssessmentStatus as any,
    token && !isPublicPage ? { token } : "skip"
  );
  const needsOnboarding = statusQuery?.needsOnboarding === true;
  const [showModal, setShowModal] = useState(false);
  // Once dismissed, don't re-open for the rest of the session (kept in sessionStorage so a page reload does not bring it back).
  const dismissKey = `healthnex:assessor-dismissed:${user?.id ?? ''}`;
  const [onboardingDismissed, setOnboardingDismissed] = useState(false);
  const dismissedThisSession = onboardingDismissed || (() => {
    try { return typeof window !== 'undefined' && sessionStorage.getItem(dismissKey) === '1'; } catch { return false; }
  })();

  // When status loads and they need onboarding, show it
  // But only if we're not on a public page to avoid annoying popups on public pages
  if (!isPublicPage && needsOnboarding && !showModal && !dismissedThisSession) {
    setShowModal(true);
  }

  if (isPublicPage) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-background text-foreground relative selection:bg-primary/20">
      <div className="relative z-10 flex min-h-screen">
        <Navigation isCollapsed={isSidebarCollapsed} setIsCollapsed={setIsSidebarCollapsed} />
        
        <main id="main-content" tabIndex={-1} className={`flex-1 min-w-0 transition-all duration-300 ease-in-out ${isSidebarCollapsed ? 'lg:ml-[60px]' : 'lg:ml-56'}`}>
          <div className="px-4 md:px-8 lg:px-10 py-6 pt-20 lg:pt-8 max-w-[1440px] mx-auto">
            {user && <GlobalHUDAlert />}
            {children}
          </div>
        </main>
      </div>

      <SymptomCheckerModal 
        isOpen={showModal} 
        onClose={() => { try { sessionStorage.setItem(dismissKey, '1'); } catch { /* storage blocked: stays closed until reload */ } setOnboardingDismissed(true); setShowModal(false); }}
        onComplete={() => setShowModal(false)}
        forceOnboarding={true}
      />
    </div>
  );
}
