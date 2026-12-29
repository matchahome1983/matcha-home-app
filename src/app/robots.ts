import type { MetadataRoute } from 'next'

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: ['/', '/p/'], disallow: ['/dashboard', '/api', '/reference', '/share', '/onboarding', '/reset-password'] }],
    sitemap: `${SITE()}/sitemap.xml`,
  }
}
