import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Help",
  description: "Get answers to common questions, find emergency numbers, or send a message to the HealthNex team.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
