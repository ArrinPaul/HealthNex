import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "About HealthNex",
  description: "Why HealthNex exists: a fast, trusted way for communities to report health problems and for officials to act on them.",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
