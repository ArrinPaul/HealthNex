"use client";

import LandingHeader from './LandingHeader';
import LandingFooter from './LandingFooter';

export default function LandingLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative min-h-screen bg-background font-sans selection:bg-primary/10 overflow-x-hidden">
      <LandingHeader />
      <main id="main-content" tabIndex={-1} className="pt-20 outline-none">{children}</main>
      <LandingFooter />
    </div>
  );
}
