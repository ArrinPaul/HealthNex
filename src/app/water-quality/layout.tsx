import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Water quality",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
