import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: "Health assistant",
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
