import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Guide",
  description: "How HealthNex works, who can do what, how reports become alerts, and what to do when something goes wrong.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
