import type { MetadataRoute } from 'next';
import { getBaseUrl, PUBLIC_PATHS } from '@/lib/siteUrl';

const builtAt = new Date(); // evaluated at build time

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getBaseUrl();
  if (!base) return [];
  return PUBLIC_PATHS.map((path) => ({ url: `${base}${path === '/' ? '' : path}`, lastModified: builtAt }));
}
