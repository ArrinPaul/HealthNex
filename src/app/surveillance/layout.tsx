import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Disease surveillance",
  description: "How HealthNex tracks reported illness in your area and turns it into early warnings.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
