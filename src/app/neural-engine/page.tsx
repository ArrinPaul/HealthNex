"use client";

import Link from 'next/link';
import InfoPage, { InfoSection } from '@/components/layout/InfoPage';

const FEATURES = [
  ['Symptom checker', 'Asks a few questions one at a time and suggests conditions to discuss with a doctor.', '/symptom-checker'],
  ['Health assistant', 'Answers health questions in English, Hindi or Bengali. You can type or speak.', '/chatbot'],
  ['Report reader', 'Reads a photo of a medical report and fills in the form for you to check.', '/health-data'],
  ['Outbreak outlook', 'Estimates how an outbreak could develop from the numbers health workers enter.', '/ai-features'],
];

export default function NeuralEnginePage() {
  return (
    <InfoPage
      eyebrow="Platform"
      title="AI in HealthNex"
      lead="AI helps people understand their symptoms and helps health workers spot patterns. It gives suggestions, never a diagnosis."
    >
      <InfoSection title="What it does">
        <ul className="divide-y divide-dashed divide-border border-y border-border">
          {FEATURES.map(([name, text, href]) => (
            <li key={name} className="py-4 grid sm:grid-cols-[12rem_1fr] gap-1 sm:gap-6">
              <Link href={href} className="font-mono text-sm font-semibold text-foreground hover:text-primary hover:underline">{name}</Link>
              <span>{text}</span>
            </li>
          ))}
        </ul>
      </InfoSection>

      <InfoSection title="What to keep in mind">
        <p>AI can be wrong. Treat every answer as a starting point for a conversation with a doctor or health worker, not as medical advice.</p>
        <p>In an emergency call <span className="font-medium text-foreground">108</span>. The health helpline is <span className="font-medium text-foreground">104</span>.</p>
      </InfoSection>
    </InfoPage>
  );
}
