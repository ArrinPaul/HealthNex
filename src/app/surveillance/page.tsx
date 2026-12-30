"use client";

import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/layout/InfoPage';
import { Button } from '@/components/ui/button';

export default function SurveillancePage() {
  return (
    <InfoPage
      eyebrow="Platform"
      title="Disease surveillance"
      lead="See reported cases and outbreaks by place and how serious they are, updated as reports come in."
    >
      <InfoSection title="What you can see">
        <ul className="list-disc pl-5 space-y-2">
          <li>A map of reported cases, with larger markers where there are more cases.</li>
          <li>A list of incidents that you can filter by disease and by severity.</li>
          <li>Active alerts sent by health workers for your area.</li>
        </ul>
      </InfoSection>

      <InfoSection title="Where the cases come from">
        <p>Citizens and health workers submit reports. Verified health workers review them before they are treated as confirmed. Official indicators from the World Health Organization add context.</p>
        <p>Sign in to see the live map and your region&apos;s alerts.</p>
        <div className="pt-2 flex gap-3">
          <Button asChild><Link href="/dashboard">Open the dashboard</Link></Button>
          <Button asChild variant="outline"><Link href="/register">Create an account</Link></Button>
        </div>
      </InfoSection>
    </InfoPage>
  );
}
