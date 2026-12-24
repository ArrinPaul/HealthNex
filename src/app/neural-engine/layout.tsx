import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "How forecasts work",
  description: "How HealthNex uses AI to estimate outbreak risk, and what those estimates can and cannot tell you.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
