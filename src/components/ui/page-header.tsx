import type { ReactNode } from 'react';

// Shared page title block: mono eyebrow, serif title, one muted lead line, optional actions.
export function PageHeader({ eyebrow, title, description, actions }: { eyebrow?: string; title: ReactNode; description?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="hero-in flex flex-wrap items-end justify-between gap-4 pb-6 mb-8 border-b border-border">
      <div className="space-y-2 min-w-0">
        {eyebrow && <p className="text-sm font-mono font-semibold text-primary">{eyebrow}</p>}
        <h1 className="text-3xl md:text-4xl tracking-tight text-balance">{title}</h1>
        {description && <p className="max-w-2xl text-base text-muted-foreground leading-relaxed">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}
