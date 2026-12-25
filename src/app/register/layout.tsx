import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Create an account",
  description: "Create a free HealthNex account to get health alerts for your area and report problems in your community.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
