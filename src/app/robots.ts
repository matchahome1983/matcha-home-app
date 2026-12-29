import type { MetadataRoute } from 'next'
import { indexingAllowed } from '@/lib/launch'

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'

// Pages carry a noindex tag until launch, so crawlers must be allowed in to read it. Private areas stay off limits either way.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: ['/'], disallow: ['/dashboard', '/api', '/reference', '/share', '/onboarding', '/reset-password'] }],
    ...(indexingAllowed() ? { sitemap: `${SITE()}/sitemap.xml` } : {}),
  }
}
