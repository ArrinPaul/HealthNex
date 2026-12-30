"use client";

import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/layout/InfoPage';

const SOURCES = [
  ['WHO Global Health Observatory', 'Official disease indicators for India.'],
  ['OpenStreetMap', 'Locations of hospitals and pharmacies, and place search.'],
  ['Open-Meteo', 'Weather and the conditions used for water-quality estimates.'],
  ['Local news headlines', 'Read by an AI model to suggest outbreak records. Health workers review these before they are treated as confirmed.'],
  ['Google Gemini and Groq', 'The AI models behind the symptom checker, health assistant and report reader.'],
];

export default function OrganizationPage() {
  return (
    <InfoPage
      eyebrow="Organisation"
      title="Organisation and data sources"
      lead="HealthNex is a regional health surveillance platform for citizens, health workers and health officials."
    >
      <InfoSection title="Partners">
        <p>We have not published a list of partner organisations yet. When that changes, it will be listed here with their agreement.</p>
        <p>
          If your organisation would like to work with us, get in touch through the <Link href="/help" className="text-primary font-medium hover:underline">help centre</Link>.
        </p>
      </InfoSection>

      <InfoSection title="Where the data comes from">
        <dl className="divide-y divide-dashed divide-border border-y border-border">
          {SOURCES.map(([name, text]) => (
            <div key={name} className="py-4 grid sm:grid-cols-[14rem_1fr] gap-1 sm:gap-6">
              <dt className="font-mono text-sm font-semibold text-foreground">{name}</dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p>Reports from citizens and health workers are the main source. Everything else adds context to them.</p>
      </InfoSection>
    </InfoPage>
  );
}
