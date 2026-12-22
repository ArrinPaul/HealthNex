"use client";

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useQuery } from 'convex/react';
import { useAuth, isAccountApproved } from '@/contexts/AuthContext';
import { Button } from '@/components/ui/button';
import LandingLayout from '@/components/layout/LandingLayout';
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

const TOOLS = [
  ['Community reports', 'Report water, health and safety problems and follow what happens next.'],
  ['Outbreak map', 'See reported cases by place and how serious they are.'],
  ['Water quality', 'Check conditions near you and report a problem with a water source.'],
  ['Symptom checker', 'Answer a few questions and get educational guidance. It does not replace a doctor.'],
  ['Health assistant', 'Ask health questions in English, Hindi or Bengali, by typing or by voice.'],
  ['Nearby care', 'Find hospitals and pharmacies close to you.'],
];

const FAQ = [
  ['How does HealthNex find health problems?', 'People report what they see. Health workers check those reports, and the system groups them by place and time so officials can notice a pattern early.'],
  ['Who can see my data?', 'Access depends on your role. Citizens see their own records, health workers see what their work needs, and only administrators can open credential documents. Read the privacy page for details.'],
  ['Does it work without internet?', 'Pages you have already opened stay available when your connection drops, and the app syncs again when you are back online.'],
  ['How do I report a problem?', 'Create an account, open Community Reports and fill in the form. You can add a photo and your location.'],
];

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
      <section className="border-b border-border">
        <div className="container mx-auto max-w-6xl px-6 py-16 md:py-24 grid lg:grid-cols-[1.2fr_1fr] gap-12 lg:gap-16 items-center">
          <div className="space-y-8">
            <h1 className="text-4xl md:text-5xl font-semibold tracking-tight text-foreground leading-[1.1] text-balance">
              Spot health problems in your community early
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed max-w-xl">
              Report unsafe water and illness from your phone. Health workers check each report and send alerts to the people it affects.
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <Button asChild size="lg"><Link href="/register">Create an account</Link></Button>
              <Button asChild size="lg" variant="outline"><a href="#how-it-works">See how it works</a></Button>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6 md:p-8">
            <div className="flex items-center justify-between gap-4 pb-5 border-b border-border">
              <h2 className="text-base font-medium text-foreground">Live snapshot</h2>
              <span className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="live-dot" aria-hidden /> Updates in real time
              </span>
            </div>
            <dl className="divide-y divide-border">
              {snapshot.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4 py-4">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-2xl font-semibold tabular-nums text-foreground">{value === undefined ? '–' : value.toLocaleString('en-IN')}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      <section className="border-b border-border">
        <div className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground mb-10">Who it is for</h2>
          <div className="grid md:grid-cols-3 gap-10">
            {ROLES.map((r) => (
              <div key={r.title} className="space-y-3 border-t border-foreground/80 pt-5">
                <h3 className="text-lg font-medium text-foreground">{r.title}</h3>
                <p className="text-base text-muted-foreground leading-relaxed">{r.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="border-b border-border bg-secondary/40 scroll-mt-20">
        <div className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground mb-10">How it works</h2>
          <ol className="grid md:grid-cols-3 gap-10">
            {STEPS.map((s, i) => (
              <li key={s.title} className="space-y-3">
                <span className="text-sm font-medium text-primary tabular-nums">Step {i + 1}</span>
                <h3 className="text-lg font-medium text-foreground">{s.title}</h3>
                <p className="text-base text-muted-foreground leading-relaxed">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="features" className="border-b border-border scroll-mt-20">
        <div className="container mx-auto max-w-6xl px-6 py-16 md:py-20">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground mb-10">What you can do</h2>
          <dl className="grid md:grid-cols-2 gap-x-16">
            {TOOLS.map(([name, text]) => (
              <div key={name} className="py-5 border-t border-border">
                <dt className="text-base font-medium text-foreground">{name}</dt>
                <dd className="mt-1 text-base text-muted-foreground leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section id="faq" className="scroll-mt-20">
        <div className="container mx-auto max-w-3xl px-6 py-16 md:py-20">
          <h2 className="text-2xl md:text-3xl font-semibold tracking-tight text-foreground mb-8">Common questions</h2>
          <div className="divide-y divide-border border-y border-border">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-foreground [&::-webkit-details-marker]:hidden">
                  {q}
                  <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45 text-xl leading-none">+</span>
                </summary>
                <p className="mt-3 text-base text-muted-foreground leading-relaxed max-w-2xl">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
    </LandingLayout>
  );
}
