import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = (process.env.NEXT_PUBLIC_APP_URL || 'https://leadradar-miami-main.vercel.app')
    .trim()
    .replace(/\/+$/, '');

  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/register-contractor', '/privacy', '/terms'],
        disallow: ['/admin', '/portal', '/api', '/login', '/auth'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
