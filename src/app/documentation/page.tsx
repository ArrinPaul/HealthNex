"use client";

import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/layout/InfoPage';

const ROLES = [
  ['Citizen', 'Submit community reports, use the symptom checker and health assistant, keep a private health record, find nearby care and read alerts for your area.'],
  ['Health worker', 'Everything a citizen can do, plus: review reports, update outbreak status and send alerts. Starts after an administrator approves your credentials.'],
  ['Administrator', 'Everything a health worker can do, plus: approve health workers, change roles, see the audit log and manage support messages.'],
];

export default function DocumentationPage() {
  return (
    <InfoPage eyebrow="Guide" title="Documentation" lead="How HealthNex works, who can do what, and what to do when something goes wrong.">
      <InfoSection title="Roles">
        <dl className="divide-y divide-dashed divide-border border-y border-border">
          {ROLES.map(([name, text]) => (
            <div key={name} className="py-4 grid sm:grid-cols-[11rem_1fr] gap-1 sm:gap-6">
              <dt className="font-mono text-sm font-semibold text-foreground">{name}</dt><dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p>A role can only change roles below it. Nobody can promote themselves, and every role change is logged.</p>
      </InfoSection>

      <InfoSection title="From report to alert">
        <ol className="list-decimal pl-5 space-y-2">
          <li>A citizen or health worker submits a report with a location, a category and how serious it is.</li>
          <li>Verified health workers review the report and update its status.</li>
          <li>When a problem is confirmed, a health worker or administrator sends an alert to everyone within a chosen radius.</li>
          <li>The alert stays active until someone marks it resolved. All of this is recorded in the audit log.</li>
        </ol>
      </InfoSection>

      <InfoSection title="AI features">
        <p>The symptom checker, health assistant, report reader and outbreak outlook use AI models. They give suggestions only. A health professional makes every decision. Read more on the <Link href="/neural-engine" className="text-primary font-medium hover:underline">AI page</Link>.</p>
      </InfoSection>

      <InfoSection title="Working offline">
        <p>Pages you have already opened stay available without a connection. Reports you submit while offline are sent when you are back online.</p>
      </InfoSection>

      <InfoSection title="Privacy and security">
        <p>Read how data is handled in the <Link href="?legal=privacy" scroll={false} className="text-primary font-medium hover:underline">privacy policy</Link> and <Link href="/privacy-code" className="text-primary font-medium hover:underline">how we protect data</Link>.</p>
      </InfoSection>

      <InfoSection title="Getting help">
        <p>Questions or problems? Visit the <Link href="/help" className="text-primary font-medium hover:underline">help centre</Link>.</p>
      </InfoSection>
    </InfoPage>
  );
}
