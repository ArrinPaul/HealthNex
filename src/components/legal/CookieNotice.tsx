"use client";

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';

const KEY = 'cookie-notice-v1';

// HealthNex sets only essential cookies, so this is a notice, not a consent choice.
// shortcut: if analytics or ads are ever added, replace this with an accept/reject banner that blocks them until accepted.
export default function CookieNotice() {
  const [show, setShow] = useState(false);
  useEffect(() => { try { setShow(!localStorage.getItem(KEY)); } catch { /* storage blocked: stay hidden */ } }, []);
  if (!show) return null;
  return (
    <div role="region" aria-label="Cookie notice" className="fixed inset-x-0 bottom-0 z-[60] border-t bg-card p-4 shadow-lg">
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
