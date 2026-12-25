"use client";

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';

const KEY = 'cookie-notice-v1';

// HealthNex sets only essential cookies, so this is a notice, not a consent choice.
// shortcut: if analytics or ads are ever added, replace this with an accept/reject banner that blocks them until accepted.
export default function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => { try { setShow(!localStorage.getItem(KEY)); } catch { /* storage blocked: stay hidden */ } }, []);
  const ref = useRef<HTMLDivElement>(null);
  // Publish the notice height so page content and the sidebar stop above it instead of being covered.
  useEffect(() => {
    const el = ref.current;
    if (!show || !el) return;
    const set = () => document.documentElement.style.setProperty('--cookie-h', `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => { ro.disconnect(); document.documentElement.style.removeProperty('--cookie-h'); };
  }, [show]);
  if (!show) return null;
  return (
    <div ref={ref} role="region" aria-label="Cookie notice" className="fixed inset-x-0 bottom-0 z-[60] border-t-2 border-border bg-card p-4">
      <div className="mx-auto flex max-w-4xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm">
          We use only the cookies needed to keep you signed in and remember your display settings. No advertising or tracking.{' '}
          <Link href="?legal=cookies" scroll={false} className="underline underline-offset-2">Details</Link>
        </p>
        <Button size="sm" onClick={() => { try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } setShow(false); }}>OK</Button>
      </div>
    </div>
  );
}
