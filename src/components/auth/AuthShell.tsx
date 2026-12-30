import Link from 'next/link';
import type { LucideIcon } from 'lucide-react';
import Logo from '@/components/layout/Logo';
import ThemeToggle from '@/components/layout/ThemeToggle';
import { Button } from '@/components/ui/button';

interface Point { icon: LucideIcon; title: string; text: string }

interface AuthShellProps {
  headline: string;
  lead: string;
  points: Point[];
  children: React.ReactNode;
}

// Shared frame for sign in and sign up: one centred sheet around the form. headline/lead/points are kept so callers do not change.
export default function AuthShell({ children }: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      <div className="flex items-center justify-between gap-4 px-4 md:px-6 h-16 border-b border-border">
        <Logo size="sm" />
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button asChild variant="ghost" size="sm"><Link href="/">Back to home</Link></Button>
        </div>
      </div>
      <main id="main-content" className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="sheet w-full max-w-md bg-card p-6 sm:p-8">{children}</div>
      </main>
    </div>
  );
}
