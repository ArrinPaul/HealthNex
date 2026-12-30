"use client";

import { useRouter } from 'next/navigation';
import { useEffect, useState, type KeyboardEvent } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { useAuth, isAccountApproved } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import LandingLayout from '@/components/layout/LandingLayout';
import Reveal from '@/components/landing/Reveal';
import { api } from '../../convex/_generated/api';

const ROLES = [
  { title: 'Citizens', text: 'Report unsafe water, illness or an outbreak near you. Get alerts for your area and find nearby hospitals and pharmacies.' },
  { title: 'Health workers', text: 'Check reports from your community, update outbreak status and send alerts. Access starts after an administrator verifies your credentials.' },
  { title: 'Health officials', text: 'Follow reports and cases on a live map, manage who can do what, and keep a record of every change.' },
];

const STEPS = [
  { title: 'Report', text: 'Citizens and health workers send a report with a location and how serious it is, from a phone.' },
  { title: 'Check', text: 'Verified health workers review each report. AI helps spot patterns and offers advice that is clearly marked as a suggestion.' },
  { title: 'Respond', text: 'Officials send alerts to the people in the affected area, and every alert is recorded.' },
];

// Each tab shows an example record. The numbers are illustrations, not real data.
const TOOLS: { id: string; name: string; text: string; sheet: string; rows: [string, string, boolean?][] }[] = [
  { id: 'reports', name: 'Community reports', text: 'Report water, health and safety problems and follow what happens next.', sheet: 'Example report', rows: [['Where', 'Ward 12, near the market'], ['What', 'Cloudy tap water'], ['Severity', 'Medium'], ['Status', 'Checked by a health worker']] },
  { id: 'map', name: 'Outbreak map', text: 'See reported cases by place and how serious they are.', sheet: 'Example cases by area', rows: [['North zone', '14'], ['Riverside', '9', true], ['Old town', '3'], ['Open outbreaks', '1', true]] },
  { id: 'water', name: 'Water quality', text: 'Check conditions near you and report a problem with a water source.', sheet: 'Example water check', rows: [['Source', 'Public tap'], ['Risk', 'Moderate', true], ['Advice', 'Boil before drinking'], ['Report a problem', 'Open the form']] },
  { id: 'symptoms', name: 'Symptom checker', text: 'Answer a few questions and get educational guidance. It does not replace a doctor.', sheet: 'Example guidance', rows: [['Symptoms', 'Fever, 2 days'], ['Suggestion', 'See a doctor today', true], ['Note', 'Guidance only, not a diagnosis']] },
  { id: 'assistant', name: 'Health assistant', text: 'Ask health questions in English, Hindi or Bengali, by typing or by voice.', sheet: 'Example question', rows: [['Language', 'Hindi'], ['Input', 'Voice'], ['Answer', 'Short, in simple words']] },
  { id: 'care', name: 'Nearby care', text: 'Find hospitals and pharmacies close to you.', sheet: 'Example search', rows: [['Near you', 'Hospital · 1.2 km'], ['Next', 'Pharmacy · 0.4 km'], ['Phone', 'Tap to call']] },
];

const FAQ = [
  ['How does HealthNex find health problems?', 'People report what they see. Health workers check those reports, and the system groups them by place and time so officials can notice a pattern early.'],
  ['Who can see my data?', 'Access depends on your role. Citizens see their own records, health workers see what their work needs, and only administrators can open credential documents. Read the privacy page for details.'],
  ['Does it work without internet?', 'Pages you have already opened stay available when your connection drops, and the app syncs again when you are back online.'],
  ['How do I report a problem?', 'Create an account, open Community Reports and fill in the form. You can add a photo and your location.'],
];

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <span className="mb-4 block font-mono text-sm font-semibold text-primary">{children}</span>;
}

function Sheet({ title, rows, className = '' }: { title: string; rows: [string, string, boolean?][]; className?: string }) {
  return (
    <div className={`sheet p-5 font-mono text-sm md:p-6 ${className}`}>
      <h3 className="mb-1 border-b-2 border-border pb-3 text-xs font-semibold text-muted-foreground">{title}</h3>
      {rows.map(([k, v, hot]) => (
        <div key={k} className="flex justify-between gap-4 border-b border-dashed border-border py-2.5 last:border-b-0">
          <span className="text-muted-foreground">{k}</span>
          <b className={`text-right font-bold ${hot ? 'text-destructive' : 'text-foreground'}`}>{v}</b>
        </div>
      ))}
    </div>
  );
}

function ToolTour() {
  const [active, setActive] = useState(0);
  const onKey = (e: KeyboardEvent, i: number) => {
    const n = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? i + 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? TOOLS.length - 1 : -1;
    if (n < 0) return;
    e.preventDefault();
    const next = (n + TOOLS.length) % TOOLS.length;
    setActive(next);
    document.getElementById(`tool-tab-${TOOLS[next].id}`)?.focus();
  };
  const t = TOOLS[active];
  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_1.1fr] lg:gap-16">
      <div role="tablist" aria-label="What you can do" aria-orientation="vertical" className="flex flex-col">
        {TOOLS.map((x, i) => (
          <button
            key={x.id}
            id={`tool-tab-${x.id}`}
            role="tab"
            type="button"
            aria-selected={i === active}
            aria-controls="tool-panel"
            tabIndex={i === active ? 0 : -1}
            onClick={() => setActive(i)}
            onMouseEnter={() => setActive(i)}
            onKeyDown={(e) => onKey(e, i)}
            className={`min-h-11 border-t border-border py-4 text-left transition-colors last:border-b ${i === active ? 'text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
          >
            <span className="flex items-baseline gap-4">
              <span className="font-mono text-sm text-primary">{String(i + 1).padStart(2, '0')}</span>
              <span className="font-serif text-xl font-semibold md:text-2xl">{x.name}</span>
            </span>
            {i === active && <span className="mt-2 block pl-10 text-base leading-relaxed text-muted-foreground">{x.text}</span>}
          </button>
        ))}
      </div>
      <div id="tool-panel" role="tabpanel" aria-labelledby={`tool-tab-${t.id}`} className="flex items-center">
        <Sheet key={t.id} title={t.sheet} rows={t.rows} className="w-full" />
      </div>
    </div>
  );
}

export default function Home() {
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [mounted, setMounted] = useState(false);
  const stats = useQuery(api.stats.getLandingPageStats);

  useEffect(() => {
    setMounted(true);
    if (isAuthenticated) router.push(isAccountApproved(user) ? '/dashboard' : '/education');
  }, [isAuthenticated, user, router]);

  if (!mounted) return <div className="min-h-screen bg-background" />;

  const snapshot = [
    ['Community reports', stats?.communityReports],
    ['Alerts sent', stats?.alertsSent],
    ['Registered members', stats?.activeUsers],
    ['Records in the network', stats?.dataNodes],
  ] as const;

  return (
    <LandingLayout>
      {/* Hero */}
      <section className="border-b border-border">
        <div className="container mx-auto grid max-w-6xl items-center gap-14 px-6 py-16 md:py-24 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
          <div className="hero-in">
            <Eyebrow>Community health reporting</Eyebrow>
            <h1 className="font-serif text-5xl font-semibold leading-[1.02] tracking-tight text-balance text-foreground md:text-7xl">
              Spot health problems in your community <em className="hl">early</em>
            </h1>
            <p className="mt-7 max-w-xl text-lg leading-relaxed text-muted-foreground md:text-xl">
              Report unsafe water and illness from your phone. Health workers check each report and send alerts to the people it affects.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Button asChild size="lg" className="h-12 rounded-none px-7 font-mono text-base"><Link href="/register">Create an account</Link></Button>
              <a href="#how-it-works" className="border-b-2 border-primary pb-0.5 font-mono text-base font-semibold text-foreground">See how it works</a>
            </div>
            <p className="mt-6 font-mono text-sm text-muted-foreground">English, Hindi and Bengali · works on a phone · pages stay open offline</p>
          </div>

          <div className="hero-in relative">
            <div className="sheet p-6 md:p-7">
              <div className="flex items-center justify-between gap-4 border-b-2 border-border pb-4">
                <h2 className="font-mono text-xs font-semibold text-muted-foreground">Live snapshot</h2>
                <span className="flex items-center gap-2 font-mono text-xs text-muted-foreground"><span className="live-dot" aria-hidden /> Updates in real time</span>
              </div>
              <dl>
                {snapshot.map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 border-b border-dashed border-border py-3.5 last:border-b-0">
                    <dt className="font-mono text-sm text-muted-foreground">{label}</dt>
                    <dd className="font-mono text-2xl font-bold tabular-nums text-foreground">{value === undefined ? '–' : value.toLocaleString('en-IN')}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </div>
      </section>

      {/* The idea */}
      <section id="how-it-works" className="scroll-mt-20 bg-foreground text-background">
        <div className="container mx-auto grid max-w-6xl gap-12 px-6 py-20 md:py-28 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <span className="mb-4 block font-mono text-sm font-semibold opacity-70">How it works</span>
            <h2 className="font-serif text-4xl font-semibold leading-[1.05] tracking-tight md:text-5xl">Reported once, <em className="hl">checked</em>, then acted on.</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed opacity-80">A problem noticed by one person becomes a record that health workers can verify and officials can answer.</p>
          </Reveal>
          <ol>
            {STEPS.map((s, i) => (
              <Reveal as="li" key={s.title} delay={i * 80} className="relative border-t border-background/25 py-6 pl-16">
                <span className="absolute left-0 top-6 font-mono text-2xl font-bold opacity-70">{String(i + 1).padStart(2, '0')}</span>
                <strong className="mb-1 block font-serif text-2xl">{s.title}</strong>
                <span className="text-base leading-relaxed opacity-80">{s.text}</span>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>

      {/* Tools */}
      <section id="features" className="scroll-mt-20 border-b border-border">
        <div className="container mx-auto max-w-6xl px-6 py-20 md:py-28">
          <Reveal>
            <Eyebrow>What you can do</Eyebrow>
            <h2 className="mb-12 max-w-2xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-foreground md:text-5xl">Six tools, one place.</h2>
          </Reveal>
          <Reveal><ToolTour /></Reveal>
          <p className="mt-8 font-mono text-xs text-muted-foreground">Records shown here are examples, not real data.</p>
        </div>
      </section>

      {/* Record keeping */}
      <section className="border-b border-border bg-secondary/40">
        <div className="container mx-auto grid max-w-6xl items-center gap-12 px-6 py-20 md:py-28 lg:grid-cols-2 lg:gap-20">
          <Reveal>
            <Eyebrow>Built to be trusted</Eyebrow>
            <h2 className="font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-foreground md:text-5xl">Every change has a name and a time.</h2>
            <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">Alerts, approvals and role changes are written to an audit log. Access follows your role, and only administrators can open credential documents.</p>
          </Reveal>
          <Reveal delay={80}>
            <Sheet title="Example audit log" rows={[['09:12', 'Worker approved by admin'], ['09:40', 'Alert sent · Riverside'], ['11:05', 'Report marked resolved'], ['14:30', 'Role changed', true]]} />
          </Reveal>
        </div>
      </section>

      {/* Roles */}
      <section className="border-b border-border">
        <div className="container mx-auto max-w-6xl px-6 py-20 md:py-28">
          <Reveal>
            <Eyebrow>Who it is for</Eyebrow>
            <h2 className="mb-12 max-w-2xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight text-foreground md:text-5xl">One network, three kinds of people.</h2>
          </Reveal>
          <div className="grid gap-10 md:grid-cols-3">
            {ROLES.map((r, i) => (
              <Reveal key={r.title} delay={i * 80} className="border-t-2 border-foreground pt-5">
                <h3 className="mb-3 font-serif text-2xl font-semibold text-foreground">{r.title}</h3>
                <p className="text-base leading-relaxed text-muted-foreground">{r.text}</p>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="scroll-mt-20">
        <div className="container mx-auto max-w-3xl px-6 py-20 md:py-28">
          <Reveal>
            <Eyebrow>Questions</Eyebrow>
            <h2 className="mb-8 font-serif text-4xl font-semibold tracking-tight text-foreground md:text-5xl">Common questions</h2>
          </Reveal>
          <div className="divide-y divide-border border-y border-border">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-xl leading-none text-muted-foreground transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 max-w-2xl text-base leading-relaxed text-muted-foreground">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Closing call */}
      <section className="bg-foreground text-background">
        <div className="container mx-auto max-w-6xl px-6 py-20 md:py-24">
          <Reveal>
            <h2 className="max-w-3xl font-serif text-4xl font-semibold leading-[1.05] tracking-tight md:text-6xl">See a problem in your community? Report it today.</h2>
            <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
              <Button asChild size="lg" variant="secondary" className="h-12 rounded-none px-7 font-mono text-base"><Link href="/register">Create an account</Link></Button>
              <Link href="/login" className="border-b-2 border-background/60 pb-0.5 font-mono text-base font-semibold">Sign in</Link>
            </div>
          </Reveal>
        </div>
      </section>
    </LandingLayout>
  );
}
