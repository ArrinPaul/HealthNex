import { test, expect, type Page } from '@playwright/test';

// Collects CSP violations and uncaught page errors so a bad header or script change fails the build.
async function watch(page: Page) {
  const problems: string[] = [];
  await page.addInitScript(() => {
    (window as any).__csp = [];
    document.addEventListener('securitypolicyviolation', (e) =>
      (window as any).__csp.push(`${e.violatedDirective} blocked ${e.blockedURI}`));
  });
  page.on('pageerror', (e) => problems.push(`pageerror: ${e.message}`));
  return async () => [...problems, ...(await page.evaluate(() => (window as any).__csp as string[]))];
}

test('login page renders, hydrates and has no CSP violations', async ({ page }) => {
  const issues = await watch(page);
  await page.goto('/login');
  const email = page.getByPlaceholder('name@example.org');
  await expect(email).toBeVisible();
  await expect(email).toHaveValue(''); // the old backdoor pre-filled admin@test.com
  await email.fill('someone@example.com');
  await expect(email).toHaveValue('someone@example.com'); // proves React hydrated, not just SSR
  expect(await issues()).toEqual([]);
});

test('landing page loads with no CSP violations', async ({ page }) => {
  const issues = await watch(page);
  await page.goto('/');
  await expect(page.locator('body')).toBeVisible();
  await page.waitForLoadState('load');
  await page.waitForTimeout(3000); // live Convex connection keeps the network busy, so no networkidle
  expect(await issues()).toEqual([]);
});

test('protected pages send anonymous visitors to login', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fdashboard/);
});

test('pages carry the security headers', async ({ request }) => {
  const res = await request.get('/login');
  const h = res.headers();
  expect(h['content-security-policy']).toContain("frame-ancestors 'none'");
  expect(h['content-security-policy']).toContain("object-src 'none'");
  expect(h['content-security-policy']).toMatch(/script-src [^;]*'nonce-/);
  expect(h['content-security-policy']).not.toMatch(/script-src [^;]*'unsafe-inline'/);
  expect(h['x-frame-options']).toBe('DENY');
  expect(h['x-content-type-options']).toBe('nosniff');
  expect(h['permissions-policy']).toContain('camera=()');
});

test('API rejects anonymous callers', async ({ request }) => {
  for (const path of ['/api/auth/me', '/api/admin/users', '/api/hospitals?lat=20&lng=77']) {
    expect((await request.get(path)).status()).toBe(401);
  }
});

test('the old admin@test.com / password login does not work', async ({ request }) => {
  const res = await request.post('/api/auth/login', {
    data: { email: 'admin@test.com', password: 'password' },
    headers: { 'x-forwarded-for': '203.0.113.7' },
  });
  expect(res.status()).not.toBe(200);
  expect(res.headers()['set-cookie'] ?? '').not.toContain('auth-token=ey');
});

test('privacy policy opens as a pop-up by its link, closes with Esc, old address redirects', async ({ page }) => {
  await page.goto('/?legal=privacy');
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Privacy policy' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(page).not.toHaveURL(/legal=/);

  await page.goto('/privacy');
  await expect(page).toHaveURL(/\?legal=privacy/);
  await expect(page.getByRole('dialog').getByRole('heading', { name: 'Privacy policy' })).toBeVisible();
});

test('cookie notice shows once and stays dismissed', async ({ page }) => {
  await page.goto('/login');
  const notice = page.getByRole('region', { name: 'Cookie notice' });
  await expect(notice).toBeVisible();
  await notice.getByRole('button', { name: 'OK' }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByRole('region', { name: 'Cookie notice' })).toHaveCount(0);
});
