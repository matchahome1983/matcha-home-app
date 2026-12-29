import type { MetadataRoute } from 'next'
import { createClient } from '@supabase/supabase-js'
import { indexingAllowed } from '@/lib/launch'

export const dynamic = 'force-dynamic'
const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'

// Lists the public pages search engines may index: the sign-up pages and every approved Pro's page.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexingAllowed()) return []   // closed until launch (set ALLOW_INDEXING=true in Vercel)
  const base = SITE()
  const out: MetadataRoute.Sitemap = [
    { url: `${base}/login`, changeFrequency: 'monthly', priority: 0.4 },
    { url: `${base}/signup`, changeFrequency: 'monthly', priority: 0.8 },
  ]
  try {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    if (url && key) {
      const sb = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
      const { data } = await sb.rpc('public_sitemap_handles')
      for (const h of (data || []) as { handle: string; updated: string }[]) out.push({ url: `${base}/p/${encodeURIComponent(h.handle)}`, lastModified: h.updated, changeFrequency: 'weekly', priority: 0.7 })
    }
  } catch {}
  return out
}
