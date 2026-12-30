import LandingLayout from './LandingLayout';
import { PageHeader } from '@/components/ui/page-header';
import Reveal from '@/components/landing/Reveal';

// One calm reading layout for the public information pages: a title, a short lead, then plain sections.
export default function InfoPage({ eyebrow, title, lead, children }: { eyebrow?: string; title: string; lead?: string; children: React.ReactNode }) {
  return (
    <LandingLayout>
      <article className="container mx-auto max-w-3xl px-6 py-12 md:py-16">
        <PageHeader eyebrow={eyebrow} title={title} description={lead} />
        <div className="space-y-10">{children}</div>
      </article>
    </LandingLayout>
  );
}

export function InfoSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <Reveal>
      <section className="space-y-3 border-t-2 border-border pt-6">
        <h2 className="text-xl tracking-tight text-foreground">{title}</h2>
        <div className="space-y-3 text-base text-muted-foreground leading-relaxed">{children}</div>
      </section>
    </Reveal>
  );
}
