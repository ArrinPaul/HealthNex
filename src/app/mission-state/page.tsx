"use client";

import InfoPage, { InfoSection } from '@/components/layout/InfoPage';

const PRINCIPLES = [
  ['Anyone can report', 'Reporting has to be quick and simple, including on a phone with a weak connection.'],
  ['Every change is recorded', 'Role changes, alerts and status updates are logged with who did them and when.'],
  ['AI assists, people decide', 'AI suggestions are marked as suggestions. Health workers and officials make the decisions.'],
  ['Live, not delayed', 'Dashboards and alerts show what is happening now, not yesterday\'s snapshot.'],
  ['You only see what you need', 'Citizens, health workers and administrators each see only what their role requires.'],
];

export default function MissionStatePage() {
  return (
    <InfoPage
      eyebrow="About"
      title="About HealthNex"
      lead="Our aim is to give every community a fast, trusted way to report health problems, and to give health officials a clear picture they can act on."
    >
      <InfoSection title="Why it exists">
        <p>Most health monitoring runs from the top down and only uses data from institutions, or it relies on citizens alone with no one to respond. HealthNex connects the two: people report from the ground, health workers verify, and officials respond through the same system.</p>
      </InfoSection>

      <InfoSection title="How we work">
        <dl className="divide-y divide-dashed divide-border border-y border-border">
          {PRINCIPLES.map(([name, text]) => (
            <div key={name} className="py-4 grid sm:grid-cols-[14rem_1fr] gap-1 sm:gap-6">
              <dt className="font-mono text-sm font-semibold text-foreground">{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>
    </InfoPage>
  );
}
