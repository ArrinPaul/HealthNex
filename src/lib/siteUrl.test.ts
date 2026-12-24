import { describe, it, expect } from 'vitest';
import { getBaseUrl, PUBLIC_PATHS } from './siteUrl';
import sitemap from '@/app/sitemap';
import robots from '@/app/robots';

describe('site url, sitemap, robots', () => {
  it('uses NEXT_PUBLIC_APP_URL and trims the slash', () => {
    expect(getBaseUrl({ NEXT_PUBLIC_APP_URL: 'https://healthnex.example/' })).toBe('https://healthnex.example');
  });
  it('never returns localhost in production', () => {
    expect(getBaseUrl({ NODE_ENV: 'production' })).toBe('');
    expect(getBaseUrl({ NODE_ENV: 'development' })).toBe('http://localhost:3000');
  });
  it('sitemap lists only public pages with the configured base', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://healthnex.example';
    const urls = sitemap().map((s) => s.url);
    expect(urls).toHaveLength(PUBLIC_PATHS.length);
    expect(urls).toContain('https://healthnex.example');
    expect(urls).toContain('https://healthnex.example/help');
    expect(urls.join()).not.toMatch(/localhost|dashboard|profile|settings/);
  });
  it('robots blocks api and signed-in pages and points at the sitemap', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://healthnex.example';
    const r = robots();
    expect((r.rules as any).disallow).toEqual(expect.arrayContaining(['/api/', '/dashboard']));
    expect(r.sitemap).toBe('https://healthnex.example/sitemap.xml');
  });
});
