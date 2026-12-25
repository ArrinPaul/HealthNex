"use client";

import { useEffect } from 'react';

// Replaces the root layout, so no site CSS is loaded here: plain inline styles in the same editorial look.
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.error('Global Error:', error);
    }
  }, [error]);

  const mono = 'ui-monospace, Consolas, monospace';
  const btn = { font: `600 13px ${mono}`, padding: '12px 22px', minHeight: 44, cursor: 'pointer', borderRadius: 4 } as const;
  return (
    <html lang="en">
      <body style={{ margin: 0, background: '#fafafa', color: '#09090b' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', padding: 20 }}>
          <div style={{ maxWidth: 480, width: '100%', padding: 32, background: '#fff', border: '2px solid #d4d4d8', boxShadow: '8px 8px 0 #09090b' }}>
            <div style={{ font: `600 13px ${mono}`, color: '#dc2626', marginBottom: 12 }}>Something went wrong</div>
            <h1 style={{ font: '600 32px/1.1 Georgia, serif', margin: '0 0 12px' }}>HealthNex could not load.</h1>
            <p style={{ font: '16px/1.6 system-ui, sans-serif', color: '#3f3f46', margin: '0 0 24px' }}>Please try again. If it keeps happening, come back in a few minutes.</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button onClick={() => reset()} style={{ ...btn, background: '#0e7490', color: '#fff', border: '2px solid #0e7490' }}>Try again</button>
              <button onClick={() => { window.location.href = '/'; }} style={{ ...btn, background: 'transparent', color: '#09090b', border: '2px solid #09090b' }}>Go to home page</button>
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
