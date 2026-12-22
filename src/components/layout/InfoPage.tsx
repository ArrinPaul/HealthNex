import LandingLayout from './LandingLayout';

// One calm reading layout for the public information pages: a title, a short lead, then plain sections.
export default function InfoPage({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <LandingLayout>
      <article className="container mx-auto max-w-3xl px-6 py-12 md:py-16">
        <header className="space-y-4 mb-12">
          <h1 className="text-3xl md:text-4xl font-semibold tracking-tight text-foreground text-balance">{title}</h1>
          {lead && <p className="text-lg text-muted-foreground leading-relaxed">{lead}</p>}
        </header>
        <div className="space-y-12">{children}</div>
      </article>
    </LandingLayout>
  );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4 border-t border-border pt-8">
      <h2 className="text-xl font-semibold tracking-tight text-foreground">{title}</h2>
      <div className="space-y-3 text-base text-muted-foreground leading-relaxed">{children}</div>
    </section>
  );
}
