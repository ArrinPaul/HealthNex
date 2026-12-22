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

// Shared frame for sign in and sign up: a quiet panel that says what the product does in plain words, and the form.
export default function AuthShell({ headline, lead, points, children }: AuthShellProps) {
  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background">
      <aside className="hidden md:flex md:w-[44%] lg:w-[40%] flex-col justify-between gap-12 p-12 lg:p-16 bg-secondary/60 border-r border-border">
        <div className="space-y-12 max-w-md">
          <Logo size="md" />
          <div className="space-y-4">
            <h2 className="text-3xl font-semibold tracking-tight text-foreground leading-tight">{headline}</h2>
            <p className="text-base text-muted-foreground leading-relaxed">{lead}</p>
          </div>
          <ul className="space-y-6">
            {points.map((p) => (
              <li key={p.title} className="flex gap-4">
                <p.icon className="w-5 h-5 mt-0.5 shrink-0 text-primary" strokeWidth={1.5} />
                <div className="space-y-1">
                  <h3 className="text-sm font-medium text-foreground">{p.title}</h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">{p.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-muted-foreground">
          In an emergency call <span className="font-medium text-foreground tabular-nums">108</span>. Health helpline <span className="font-medium text-foreground tabular-nums">104</span>.
        </p>
      </aside>

      <main className="flex-1 flex flex-col">
        <div className="flex items-center justify-between gap-4 p-4 md:p-6">
          <div className="md:invisible"><Logo size="sm" /></div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm"><Link href="/">Back to home</Link></Button>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center px-4 pb-12 md:px-12">
          <div className="w-full max-w-md">{children}</div>
        </div>
      </main>
    </div>
  );
}
