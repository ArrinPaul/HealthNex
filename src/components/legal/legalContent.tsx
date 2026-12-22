import Link from 'next/link';
import type { ReactNode } from 'react';

// Shown in the pop-up for ?legal=<slug>. Keep every claim true to the code: update this file when the product changes.
const Sec = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2 border-t pt-5 first:border-t-0 first:pt-0">
    <h3 className="text-base font-semibold text-foreground">{title}</h3>
    <div className="space-y-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
  </section>
);
const B = ({ children }: { children: ReactNode }) => <strong className="text-foreground">{children}</strong>;
const Rows = ({ rows }: { rows: string[][] }) => (
  <dl className="divide-y border-y">
    {rows.map(([n, t]) => (
      <div key={n} className="py-2.5 grid sm:grid-cols-[11rem_1fr] gap-1 sm:gap-4">
        <dt className="font-medium text-foreground">{n}</dt><dd>{t}</dd>
      </div>
    ))}
  </dl>
);

// Set NEXT_PUBLIC_GRIEVANCE_CONTACT (a name and email or address) once the operator has appointed a grievance contact.
const grievance = process.env.NEXT_PUBLIC_GRIEVANCE_CONTACT;

export const LEGAL: Record<string, { title: string; lead: string; body: ReactNode }> = {
  privacy: {
    title: 'Privacy policy',
    lead: 'What we collect, why, who can see it, and the rights you have. Version 1.0, effective 23 October 2026.',
    body: (
      <div className="space-y-5">
        <Sec title="What we collect">
          <ul className="list-disc pl-5 space-y-1.5">
            <li><B>Account details:</B> name, email and a hashed password (never stored in readable form).</li>
            <li><B>Health worker documents:</B> licences or institutional IDs you upload to request the health worker role. Stored privately; only administrators can open them.</li>
            <li><B>Health records you add:</B> vitals, symptoms, medicines and water observations. Health information is sensitive, so we treat it with extra care.</li>
            <li><B>Community reports:</B> what you saw, where, how serious, and an optional photo. Private file links are removed from anything shown publicly.</li>
            <li><B>Support messages</B> you send through the help form.</li>
            <li><B>Your location</B> only if you allow it in your browser, or choose a place yourself, to show nearby alerts and care.</li>
          </ul>
        </Sec>
        <Sec title="Why we use it">
          <p>To run your account, show alerts that matter to your area, let health workers and officials act on reports, and give you health guidance. We use it for nothing else, and we do not sell it or share it with advertisers.</p>
        </Sec>
        <Sec title="AI features">
          <p>Symptom guidance, forecasts and the assistant use AI services (Google Gemini and Groq). <B>Your name, email and password are never sent to them.</B> What you type into an AI feature is sent so it can answer, so please do not include names or phone numbers. AI output is information, not a diagnosis or prescription. Always ask a qualified doctor.</p>
        </Sec>
        <Sec title="Services that help us run HealthNex">
          <Rows rows={[
            ['Convex', 'Database and private file storage.'],
            ['Google Gemini, Groq', 'Answers to health questions you ask.'],
            ['Open-Meteo, Nominatim', 'Weather data and place search.'],
            ['OpenStreetMap', 'Map pictures. Your device contacts their servers when a map is shown, so they can see your IP address.'],
          ]} />
          <p>Some of these services run outside India, so your data may be processed in other countries.</p>
        </Sec>
        <Sec title="How long we keep it">
          <p>You can delete your own health records and community reports at any time, which also removes their files. Health worker credentials are kept while the person is an active health worker. Other data is kept while your account is active. To close your account and have the rest erased, ask us through the <Link href="/help" className="text-primary underline underline-offset-2">help centre</Link>.</p>
        </Sec>
        <Sec title="Your rights">
          <p>Under India&apos;s Digital Personal Data Protection Act, 2023 you can ask to see your data, correct it, have it erased, withdraw consent, and complain to us. If we cannot resolve a complaint you can take it to the Data Protection Board of India once it is operating.</p>
        </Sec>
        <Sec title="Contact and complaints">
          <p>{grievance ? <>Privacy and grievance contact: <B>{grievance}</B>.</> : <>Write to our privacy desk through the <Link href="/help" className="text-primary underline underline-offset-2">help centre</Link>.</>}</p>
        </Sec>
        <p className="text-xs text-muted-foreground">Related: <Link href="?legal=cookies" scroll={false} className="underline underline-offset-2">Cookies</Link> · <Link href="?legal=security" scroll={false} className="underline underline-offset-2">How we protect data</Link></p>
      </div>
    ),
  },
  cookies: {
    title: 'Cookies and device storage',
    lead: 'HealthNex uses only what it needs to work. There are no advertising or analytics cookies.',
    body: (
      <div className="space-y-5">
        <Sec title="What is stored on your device">
          <Rows rows={[
            ['Sign-in cookie', 'Keeps you signed in. Needed for the site to work. Not readable by scripts. Expires after one day or when you sign out.'],
            ['Display settings', 'Theme, text size, contrast and language, saved in your browser so the site looks the way you chose.'],
            ['Offline copy', 'Pages you have opened are saved so they still work without a connection.'],
            ['This notice', 'A note that you have seen this message.'],
          ]} />
        </Sec>
        <Sec title="What we do not use">
          <p>No advertising, tracking or analytics cookies, and no cookies that follow you to other sites.</p>
        </Sec>
        <Sec title="Other sites that see your visit">
          <p>When a map is shown, your device loads map pictures from OpenStreetMap, which can see your IP address. They may set their own cookies under their own policy.</p>
        </Sec>
        <Sec title="Your choices">
          <p>You can clear cookies and site data in your browser settings at any time. You will be signed out and your display settings reset. If you block the sign-in cookie, you cannot sign in.</p>
        </Sec>
        <p className="text-xs text-muted-foreground">Related: <Link href="?legal=privacy" scroll={false} className="underline underline-offset-2">Privacy policy</Link></p>
      </div>
    ),
  },
  security: {
    title: 'How we protect data',
    lead: 'The protections HealthNex applies to accounts, health records and uploaded documents.',
    body: (
      <div className="space-y-5">
        <Rows rows={[
          ['Roles decide access', 'The server checks your role on every request. Citizens, health workers and administrators each see only what their role needs.'],
          ['Sign-in is protected', 'Passwords are stored hashed. Repeated wrong guesses are slowed down, per address and per account.'],
          ['Sessions end when they should', 'A session lasts one day. Changing your password ends your older sessions, and disabling an account blocks it straight away.'],
          ['Documents stay private', 'Credential files are stored privately and only administrators can open them, through a protected download.'],
          ['Uploads are checked', 'Files are checked for size and real type before they are stored.'],
          ['Changes are recorded', 'Role changes, alerts and status updates go to an audit log showing who did what and when.'],
          ['Connections are encrypted', 'The site is served over HTTPS and tells browsers to keep using it.'],
        ]} />
        <Sec title="Limits">
          <p>No system is perfectly secure. HealthNex does not use end-to-end encryption: health workers and administrators can read the records their role allows. If you find a security problem, tell us through the <Link href="/help" className="text-primary underline underline-offset-2">help centre</Link> and please do not post it publicly.</p>
        </Sec>
      </div>
    ),
  },
};
