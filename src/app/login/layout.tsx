import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to HealthNex to see health alerts, report problems and use your records.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
