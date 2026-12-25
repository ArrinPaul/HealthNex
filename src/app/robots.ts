import type { MetadataRoute } from 'next';
import { getBaseUrl } from '@/lib/siteUrl';

export default function robots(): MetadataRoute.Robots {
  const base = getBaseUrl();
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/dashboard', '/admin', '/profile', '/settings', '/language-settings', '/alerts', '/health-data', '/water-quality', '/ai-features', '/chatbot', '/community-reports', '/vault', '/resources', '/symptom-checker', '/user-management', '/onboarding', '/pending-approval', '/education'],
    },
    ...(base ? { sitemap: `${base}/sitemap.xml`, host: base } : {}),
  };
}
