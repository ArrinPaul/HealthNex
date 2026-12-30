// Screenshots every page for UI review. Usage:
//   node scripts/ui-shots.mjs <outDir> [--role admin|health-worker|public-user] [--only a,b] [--users <session-users.json>]
// Uses a TEST session for your LOCAL dev app: it signs a cookie with JWT_SECRET from .env.local for an existing
// dev user of the chosen role (no passwords). Needs the app running on http://localhost:3100.
import { readFileSync, mkdirSync } from 'node:fs';
import jwt from 'jsonwebtoken';
import { chromium } from '@playwright/test';

const arg = (n, d) => { const i = process.argv.indexOf(n); return i > -1 ? process.argv[i + 1] : d; };
const outDir = process.argv[2];
const role = arg('--role', 'admin');
const only = arg('--only', '')?.split(',').filter(Boolean);
const usersFile = arg('--users');
const BASE = 'http://localhost:3100';

const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).filter((l) => /^[A-Z_]+=/.test(l))
  .map((l) => [l.split('=')[0], l.slice(l.indexOf('=') + 1).split(' #')[0].trim()]));
const userId = JSON.parse(readFileSync(usersFile, 'utf8'))[role];
if (!userId) throw new Error(`no dev user for role ${role}`);
const token = jwt.sign({ userId, email: 'ui-review@example.com', role }, env.JWT_SECRET, { algorithm: 'HS256', expiresIn: '1h' });

const PAGES = {
  home: '/', login: '/login', register: '/register', dashboard: '/dashboard', alerts: '/alerts',
  'health-data': '/health-data', 'community-reports': '/community-reports', 'water-quality': '/water-quality',
  'ai-features': '/ai-features', chatbot: '/chatbot', 'symptom-checker': '/symptom-checker', surveillance: '/surveillance',
  'neural-engine': '/neural-engine', 'mission-state': '/mission-state', organization: '/organization', education: '/education',
  resources: '/resources', vault: '/vault', profile: '/profile', settings: '/settings', 'language-settings': '/language-settings',
  admin: '/admin', 'audit-logs': '/admin/audit-logs', 'user-management': '/user-management', onboarding: '/onboarding',
  'pending-approval': '/pending-approval', help: '/help', documentation: '/documentation', privacy: '/privacy', 'privacy-code': '/privacy-code',
};
const VIEWPORTS = { desktop: { width: 1440, height: 900 }, mobile: { width: 390, height: 844 } };

mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome' });
const results = [];
for (const [vpName, viewport] of Object.entries(VIEWPORTS)) {
  const ctx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const publicCtx = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  await ctx.addCookies([{ name: 'auth-token', value: token, url: BASE }]);
  for (const [name, path] of Object.entries(PAGES)) {
    if (only?.length && !only.includes(name)) continue;
    const anon = ['home', 'login', 'register'].includes(name);
    const page = await (anon ? publicCtx : ctx).newPage();
    const errors = [];
    // The dev user has already onboarded and would be redirected away, so show the page as a brand-new user.
    if (name === 'onboarding') await page.route('**/api/auth/me', async (route) => {
      const res = await route.fetch(); const body = await res.json();
      if (body.user) body.user.onboardingCompleted = false;
      await route.fulfill({ response: res, json: body });
    });
    page.on('pageerror', (e) => errors.push(e.message.slice(0, 120)));
    try {
      let ok = false;
      for (let attempt = 1; attempt <= 3 && !ok; attempt++) {
        await page.goto(BASE + path, { waitUntil: 'load', timeout: 60000 });
        // wait for real content (the app shows a short loading state while the session resolves)
        await page.waitForFunction(() => document.body.innerText.trim().length > 150, null, { timeout: 20000 }).catch(() => {});
        await page.waitForTimeout(2500);
        // trigger lazy content, then return to top
        await page.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 700) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 120)); } window.scrollTo(0, 0); });
        await page.waitForTimeout(600);
        const shot = await page.screenshot({ path: `${outDir}/${name}-${vpName}.png` });
        // a blank page compresses to a few KB; retry instead of handing a blank to a reviewer
        ok = shot.length > 20000;
        if (!ok) results.push(`${name}-${vpName}: blank on attempt ${attempt}`);
      }
      await page.screenshot({ path: `${outDir}/${name}-${vpName}-full.png`, fullPage: true });
      results.push(`${name}-${vpName}: ${ok ? 'ok' : 'STILL BLANK'} final=${new URL(page.url()).pathname}${errors.length ? ' errors=' + errors.length : ''}`);
    } catch (e) { results.push(`${name}-${vpName}: FAILED ${String(e.message).slice(0, 80)}`); }
    await page.close();
  }
  await ctx.close(); await publicCtx.close();
}
await browser.close();
console.log(results.join('\n'));
