"use client";

import Link from 'next/link';
import { useRouter, usePathname } from 'next/navigation';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Menu, X, Zap, ChevronRight } from 'lucide-react';
import ThemeToggle from './ThemeToggle';
import Logo from './Logo';

import { useAuth, isAccountApproved } from '@/contexts/AuthContext';

export default function LandingHeader() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const pathname = usePathname();
  // Landing anchors only make sense on the home page; elsewhere link to the real pages.
  const links = pathname === '/'
    ? [{ href: '/#how-it-works', label: 'How it works' }, { href: '/#features', label: 'What you can do' }, { href: '/#faq', label: 'FAQ' }]
    : [{ href: '/mission-state', label: 'About' }, { href: '/documentation', label: 'Guide' }, { href: '/help', label: 'Help' }];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-xl border-b border-border">
      <div className="container mx-auto px-6 h-20 flex items-center justify-between">
        <Logo size="md" />

        <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          {links.map(l => <Link key={l.href} href={l.href} className="hover:text-primary transition-colors">{l.label}</Link>)}
        </nav>

        <div className="flex items-center gap-6">
          <ThemeToggle />
          <div className="hidden md:flex items-center gap-4">
            {isAuthenticated ? (
              <Button 
                onClick={() => {
                  if (!isAccountApproved(user)) {
                    router.push('/education');
                  } else {
                    router.push('/dashboard');
                  }
                }} 
                className="h-11 px-8 rounded-xl font-semibold bg-primary text-primary-foreground hover:shadow-xl hover:shadow-primary/20 transition-all"
              >
                {!isAccountApproved(user) ? 'Education' : 'Dashboard'}
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" className="text-sm font-medium">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button onClick={() => router.push('/register')} className="h-10 px-6 rounded-xl font-medium bg-primary text-primary-foreground hover:shadow-lg hover:shadow-primary/20 transition-all">
                  Get Started
                </Button>
              </>
            )}
          </div>
          <button className="lg:hidden p-2" aria-label={isMenuOpen ? "Close menu" : "Open menu"} aria-expanded={isMenuOpen} onClick={() => setIsMenuOpen(!isMenuOpen)}>
            {isMenuOpen ? <X className="w-8 h-8" /> : <Menu className="w-8 h-8" />}
          </button>
        </div>
      </div>
      
      {/* Mobile Menu */}
      {isMenuOpen && (
        <div style={{ backgroundColor: "var(--background)" }} className="lg:hidden absolute top-20 left-0 right-0 max-h-[calc(100vh-5rem)] overflow-y-auto bg-background shadow-lg border-b border-border p-6 flex flex-col gap-6 animate-in slide-in-from-top duration-300">
          <nav className="flex flex-col gap-4 text-sm font-medium text-muted-foreground">
            {links.map(l => <Link key={l.href} href={l.href} onClick={() => setIsMenuOpen(false)} className="hover:text-primary transition-colors">{l.label}</Link>)}
          </nav>
          <div className="flex flex-col gap-4">
            {isAuthenticated ? (
              <Button 
                onClick={() => { 
                  if (!isAccountApproved(user)) {
                    router.push('/education');
                  } else {
                    router.push('/dashboard');
                  }
                  setIsMenuOpen(false); 
                }} 
                className="w-full h-11 rounded-xl font-semibold bg-primary text-primary-foreground"
              >
                {!isAccountApproved(user) ? 'Education' : 'Dashboard'}
              </Button>
            ) : (
              <>
                <Button asChild variant="ghost" className="w-full justify-start text-sm font-medium">
                  <Link href="/login">Sign In</Link>
                </Button>
                <Button onClick={() => { router.push('/register'); setIsMenuOpen(false); }} className="w-full h-10 rounded-xl font-medium bg-primary text-primary-foreground">
                  Get Started
                </Button>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

