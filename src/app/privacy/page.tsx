import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/layout/InfoPage';

export const metadata = {
  title: 'Privacy Policy | HealthNex',
  description: 'HealthNex Privacy Policy outlining data protection, security safeguards, and privacy rights under Indian data-protection law.',
};

export default function PrivacyPage() {
  return (
    <InfoPage title="Privacy policy" lead="What we collect, why we collect it, who can see it, and the rights you have over it.">
      <dl className="grid sm:grid-cols-3 gap-6 text-sm">
        <div><dt className="text-muted-foreground">Effective date</dt><dd className="mt-1 font-medium text-foreground">23 October 2026</dd></div>
        <div><dt className="text-muted-foreground">Version</dt><dd className="mt-1 font-medium text-foreground">1.0</dd></div>
        <div><dt className="text-muted-foreground">Jurisdiction</dt><dd className="mt-1 font-medium text-foreground">India (DPDP Act, 2023 and IT Act)</dd></div>
      </dl>

      <InfoSection title="In short">
        <ul className="list-disc pl-5 space-y-2">
          <li>Passwords are stored in a scrambled (hashed) form that cannot be read back. Sign-in sessions are signed, expire after one day and end when you change your password.</li>
          <li>Community reports never expose private file links. Names, emails and passwords are never sent to outside AI services.</li>
          <li>If a file fails to delete, it is queued and removed once we confirm nothing else uses it.</li>
        </ul>
      </InfoSection>

      <InfoSection title="1. Introduction and mission">
        <p>HealthNex is an open-source, community-driven disease surveillance and environmental health monitoring platform. Our mission is to help local communities, verified healthcare professionals, and public health authorities detect and respond to localized health risks and waterborne hazards while maintaining strong standards of data privacy.</p>
      </InfoSection>

      <InfoSection title="2. Legal framework and Indian law">
        <p>HealthNex operates in accordance with the <strong className="text-foreground">Digital Personal Data Protection Act, 2023 (DPDP Act)</strong> and the <strong className="text-foreground">Information Technology Act, 2000</strong> (including the SPDI Rules, 2011). We follow the core principles of purpose limitation, data minimization, protected storage and user rights.</p>
        <p><strong className="text-foreground">Regulatory note.</strong> Some administrative rules and the Data Protection Board under the DPDP Act are still awaiting full notification by the Government of India. HealthNex has put the required technical safeguards and purpose controls in place already.</p>
      </InfoSection>

      <InfoSection title="3. Information we collect">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-foreground">Account details:</strong> full name, email and a securely hashed password. Plaintext passwords are never stored or logged.</li>
          <li><strong className="text-foreground">Health worker verification documents:</strong> medical licences or institutional IDs uploaded by people requesting the health worker role. They are stored privately and only administrators can open them.</li>
          <li><strong className="text-foreground">Personal health vault data:</strong> vitals, symptoms, medications and water-quality observations you submit, stored in private records that only you (and administrators, where the role requires it) can access.</li>
          <li><strong className="text-foreground">Community outbreak reports:</strong> disease observations, regional coordinates, severity and optional photos. Private file links are removed from anything shown to the public.</li>
          <li><strong className="text-foreground">Support messages:</strong> messages sent through our contact form, which is limited to 10 per hour per address.</li>
        </ul>
      </InfoSection>

      <InfoSection title="4. AI features and safety">
        <p>HealthNex uses AI models (Google Gemini and Groq) for symptom guidance, outbreak estimates and health answers.</p>
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-foreground">Information only:</strong> AI output is not a diagnosis, medical advice or a prescription. Always consult a qualified medical professional.</li>
          <li><strong className="text-foreground">No invented diagnoses:</strong> if an AI provider is unavailable, we say so. We never show made-up confidence scores or substitute diagnoses.</li>
          <li><strong className="text-foreground">No personal identifiers sent:</strong> names, emails and passwords are never sent to AI services.</li>
        </ul>
      </InfoSection>

      <InfoSection title="5. Services that process data for us">
        <p>We do not sell, rent or trade your data, and we do not share it with advertising networks. Data processing is supported by:</p>
        <dl className="divide-y divide-border border-y border-border">
          {[
            ['Convex', 'Database and access-controlled file storage.'],
            ['Google Gemini and Groq', 'Processing of health questions that do not identify you.'],
            ['Open-Meteo and Nominatim', 'Weather data and place search, without personal tracking.'],
          ].map(([name, text]) => (
            <div key={name} className="py-3 grid sm:grid-cols-[14rem_1fr] gap-1 sm:gap-6">
              <dt className="font-medium text-foreground">{name}</dt><dd>{text}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>

      <InfoSection title="6. Security safeguards">
        <ul className="list-disc pl-5 space-y-2">
          <li><strong className="text-foreground">Signed sessions:</strong> your sign-in is digitally signed and cannot be altered. It expires after one day.</li>
          <li><strong className="text-foreground">Role-based access:</strong> the server checks your role on every request, so you can only reach your own records and what your role allows.</li>
          <li><strong className="text-foreground">No caching of sensitive responses:</strong> private pages and data are marked so that shared caches do not keep them.</li>
          <li><strong className="text-foreground">Cross-checks on files:</strong> before a file is linked or deleted we check it is not used by another record, so one user cannot reach or remove another user&apos;s files.</li>
        </ul>
      </InfoSection>

      <InfoSection title="7. Data retention and deletion">
        <p>You can delete your personal health vault data and your community reports yourself. Deleting them also removes the stored files. Approved health-worker credentials are kept while the professional affiliation is active.</p>
        <p>Our full retention and recovery procedures are available on request through the <Link href="/help" className="text-primary font-medium hover:underline">help centre</Link>.</p>
      </InfoSection>

      <InfoSection title="8. Your privacy rights">
        <p>Under Indian data protection law you can ask to see your personal data, correct inaccurate records, request deletion of your account, and raise a privacy complaint with us.</p>
      </InfoSection>

      <InfoSection title="9. Contact and grievances">
        <p>For questions, rights requests or feedback about privacy, write to our privacy and compliance desk through the <Link href="/help" className="text-primary font-medium hover:underline">help centre</Link>. This is the HealthNex open-source health intelligence initiative.</p>
      </InfoSection>
    </InfoPage>
  );
}
