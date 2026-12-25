"use client";

import Link from 'next/link';
import Logo from './Logo';

const col = 'space-y-3 text-sm text-muted-foreground';
const link = 'hover:text-foreground transition-colors';
const head = 'font-mono text-xs font-semibold text-muted-foreground mb-4';

export default function LandingFooter() {
  return (
    <footer className="border-t border-border">
      <div className="container mx-auto px-6 py-14 grid md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <Logo size="md" />
          <p className="max-w-sm text-sm leading-relaxed text-muted-foreground">Helping communities and health organizations work together to monitor and respond to health issues.</p>
        </div>
        <div>
          <h4 className={head}>Platform</h4>
          <ul className={col}>
            <li><Link href="/surveillance" className={link}>Surveillance overview</Link></li>
            <li><Link href="/neural-engine" className={link}>AI insights</Link></li>
            <li><Link href="/documentation" className={link}>Documentation</Link></li>
          </ul>
        </div>
        <div>
          <h4 className={head}><Link href="/organization" className={link}>Organization</Link></h4>
          <ul className={col}>
            <li><Link href="?legal=privacy" scroll={false} className={link}>Privacy policy</Link></li>
            <li><Link href="?legal=security" scroll={false} className={link}>How we protect data</Link></li>
            <li><Link href="?legal=cookies" scroll={false} className={link}>Cookies</Link></li>
            <li><Link href="/mission-state" className={link}>Mission</Link></li>
            <li><Link href="/help" className={link}>Help centre</Link></li>
          </ul>
        </div>
      </div>
      <div className="container mx-auto px-6 py-5 border-t border-dashed border-border font-mono text-xs text-muted-foreground">
        &copy; 2026 HealthNex
      </div>
    </footer>
  );
}
