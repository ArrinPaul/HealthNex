"use client";

import Link from 'next/link';
import Logo from './Logo';

export default function LandingFooter() {
  return (
    <footer className="py-20 border-t border-border bg-secondary/50">
      <div className="container mx-auto px-6 grid md:grid-cols-4 gap-12">
        <div className="col-span-2 space-y-6">
          <Logo size="lg" />
          <p className="text-base leading-relaxed text-muted-foreground">Helping communities and health organizations work together to monitor and respond to health issues.</p>
        </div>
        <div>
          <h4 className="font-medium text-sm mb-6 text-foreground">Platform</h4>
          <ul className="space-y-4 text-sm text-muted-foreground">
            <li><Link href="/surveillance" className="hover:text-primary transition-all">Surveillance overview</Link></li>
            <li><Link href="/neural-engine" className="hover:text-primary transition-all">AI insights</Link></li>
            <li><Link href="/documentation" className="hover:text-primary transition-all">Documentation</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="font-medium text-sm mb-6 text-foreground">
            <Link href="/organization" className="hover:opacity-80 transition-all">Organization</Link>
          </h4>
          <ul className="space-y-4 text-sm text-muted-foreground">
            <li><Link href="?legal=privacy" scroll={false} className="hover:text-primary transition-all">Privacy policy</Link></li>
            <li><Link href="?legal=security" scroll={false} className="hover:text-primary transition-all">How we protect data</Link></li>
            <li><Link href="?legal=cookies" scroll={false} className="hover:text-primary transition-all">Cookies</Link></li>
            <li><Link href="/mission-state" className="hover:text-primary transition-all">Mission</Link></li>
            <li><Link href="/help" className="hover:text-primary transition-all">Help centre</Link></li>
          </ul>
        </div>
      </div>
      <div className="container mx-auto px-6 pt-12 mt-12 border-t border-border flex flex-col md:flex-row justify-between items-center text-xs text-muted-foreground">
         <span>&copy; 2026 HealthNex</span>
      </div>
    </footer>
  );
}
