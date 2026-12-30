'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/button';

export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error('Page Error:', error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col justify-center px-6 py-16">
      <span className="mb-4 font-mono text-sm font-semibold text-destructive">Something went wrong</span>
      <h1 className="font-serif text-4xl font-semibold leading-tight tracking-tight text-foreground">This page could not load.</h1>
      <p className="mt-4 text-base leading-relaxed text-muted-foreground">Please try again. If it keeps happening, go back to the home page and open the page from there.</p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={() => reset()} className="h-11 px-6">Try again</Button>
        <Button variant="outline" onClick={() => { window.location.href = '/'; }} className="h-11 px-6">Go to home page</Button>
      </div>
    </div>
  );
}
