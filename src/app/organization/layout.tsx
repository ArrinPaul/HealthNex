import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Organisation and data sources",
  description: "Who runs HealthNex and where its health and water data comes from.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
