import InfoPage, { InfoSection } from '@/components/layout/InfoPage';

export const metadata = {
  title: 'How we protect data | HealthNex',
  description: 'The protections HealthNex applies to accounts, health records and uploaded documents.',
};

const MEASURES = [
  ['Roles decide access', 'The server checks your role on every request. Citizens, health workers and administrators each see only what their role needs.'],
  ['Sign-in is protected', 'Passwords are stored hashed, never in readable form. Repeated wrong guesses are slowed down, per address and per account.'],
  ['Sessions end when they should', 'A session lasts one day. Changing your password ends all your older sessions, and disabling an account blocks it straight away.'],
  ['Documents stay private', 'Credential files are stored privately and only administrators can open them, through a protected download rather than a public link.'],
  ['Uploads are checked', 'Files are checked for size and for what they really are, not only what they claim to be, before they are stored.'],
  ['Changes are recorded', 'Role changes, alerts and status updates are written to an audit log that shows who did what and when.'],
  ['Connections are encrypted', 'The site is served over HTTPS and tells browsers to keep using it.'],
];

export default function PrivacyCodePage() {
  return (
    <InfoPage title="How we protect data" lead="The protections HealthNex applies to accounts, health records and uploaded documents, in plain terms.">
      <InfoSection title="What we do">
        <dl className="divide-y divide-border border-y border-border">
          {MEASURES.map(([name, text]) => (
            <div key={name} className="py-4 grid sm:grid-cols-[15rem_1fr] gap-1 sm:gap-6">
              <dt className="font-medium text-foreground">{name}</dt><dd>{text}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>

      <InfoSection title="What this does not mean">
        <p>No system is perfectly secure. HealthNex does not claim end-to-end encryption: health workers and administrators can read the records their role allows.</p>
        <p>If you think you have found a security problem, please tell us through the help centre and do not post it publicly.</p>
      </InfoSection>
    </InfoPage>
  );
}
