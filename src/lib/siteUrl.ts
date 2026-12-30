/** Public base URL without a trailing slash. Empty string in production when none is configured (never localhost there). */
export function getBaseUrl(env: Record<string, string | undefined> = process.env): string {
  const url =
    env.NEXT_PUBLIC_APP_URL ||
    (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
    (env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');
  return url.replace(/\/+$/, '');
}

export const PUBLIC_PATHS = ['/', '/login', '/register', '/help', '/documentation', '/organization', '/mission-state', '/surveillance', '/neural-engine'];
