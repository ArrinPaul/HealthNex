"use client";

import { useState } from 'react';
import InfoPage, { InfoSection } from '@/components/layout/InfoPage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';

const FAQ = [
  ['How do I report a health problem?', 'Sign in, open Community Reports and fill in the form. Add your location, what you saw and a photo if you can.'],
  ['How reliable are the outbreak estimates?', 'They come from an AI model using the numbers health workers enter. Treat them as a guide for planning, not as a forecast.'],
  ['What should I do after a water quality alert?', 'Do not drink from the affected source. Follow the steps in the alert and check for updates.'],
  ['How do I change the language?', 'Open Settings and choose English, Hindi or Bengali (Hindi and Bengali are partly translated).'],
  ['Does it work offline?', 'Pages you have already opened stay available without a connection. New reports are sent when you are back online.'],
];

const EMERGENCY = [
  ['112', 'National emergency number'],
  ['108', 'Ambulance and medical emergency'],
  ['104', 'Health helpline'],
  ['1098', 'Child helpline'],
];

export default function HelpPage() {
  const { token } = useAuth();
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch('/api/support/ticket', { method: 'POST', headers, body: JSON.stringify(formData) });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to submit support ticket');

      toast.success('Message sent', { description: 'Our team will reply to your email address.' });
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error: any) {
      toast.error('Could not send your message', {
        description: error?.message || 'Please check your connection and try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const field = 'h-11 text-base md:text-sm';

  return (
    <InfoPage eyebrow="Support" title="Help centre" lead="Find answers, or send a message to the team.">
      <InfoSection title="In an emergency">
        <p>If someone is in danger, call for help first. These numbers work across India.</p>
        <dl className="grid grid-cols-2 md:grid-cols-4 gap-6 pt-2">
          {EMERGENCY.map(([number, label]) => (
            <div key={number}>
              <dt className="text-3xl font-mono font-semibold tabular-nums"><a href={`tel:${number}`} className="text-destructive underline underline-offset-4">{number}</a></dt>
              <dd className="mt-1 text-sm text-muted-foreground">{label}</dd>
            </div>
          ))}
        </dl>
      </InfoSection>

      <InfoSection title="Common questions">
        <div className="divide-y divide-dashed divide-border border-y border-border">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-foreground [&::-webkit-details-marker]:hidden">
                {q}
                <span aria-hidden className="text-muted-foreground transition-transform group-open:rotate-45 text-xl leading-none">+</span>
              </summary>
              <p className="mt-3 max-w-2xl">{a}</p>
            </details>
          ))}
        </div>
      </InfoSection>

      <InfoSection title="Send us a message">
        <form onSubmit={handleSubmit} className="sheet bg-card p-5 sm:p-6 space-y-5">
          <div className="grid sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <Label htmlFor="name" className="font-mono text-xs font-semibold text-muted-foreground">Name</Label>
              <Input id="name" autoComplete="name" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required maxLength={100} className={field} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="email" className="font-mono text-xs font-semibold text-muted-foreground">Email</Label>
              <Input id="email" type="email" autoComplete="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required maxLength={255} className={field} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="subject" className="font-mono text-xs font-semibold text-muted-foreground">Subject</Label>
            <Input id="subject" value={formData.subject} onChange={(e) => setFormData({ ...formData, subject: e.target.value })} required maxLength={200} className={field} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="message" className="font-mono text-xs font-semibold text-muted-foreground">Message</Label>
            <Textarea id="message" rows={6} value={formData.message} onChange={(e) => setFormData({ ...formData, message: e.target.value })} required maxLength={5000} className="text-base md:text-sm" />
          </div>
          <Button type="submit" size="lg" disabled={loading}>{loading ? 'Sending…' : 'Send message'}</Button>
        </form>
      </InfoSection>
    </InfoPage>
  );
}
