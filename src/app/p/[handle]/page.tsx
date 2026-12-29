import { indexingAllowed } from '@/lib/launch'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { displayName } from '@/lib/services'

type Props = { params: Promise<{ handle: string }> }
async function load(handle: string) {
  const supabase = await createClient()
  const { data } = await supabase.rpc('public_pro_by_handle', { p_handle: handle })
  const { data: { user } } = await supabase.auth.getUser()
  const { data: refs } = data ? await supabase.rpc('pro_references_public', { p_pro: data.id }) : { data: [] }
  return { pro: data as any, user, refs: (refs || []) as any[] }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { handle } = await params
  const { pro } = await load(handle)
  if (!pro) return { title: 'Matcha Home' }
  const first = String(pro.full_name || '').split(' ')[0]
  return { title: `${pro.full_name} | Matcha Home`, description: `Book ${first} on Matcha Home. ID and background checked${pro.city ? ', serving ' + pro.city : ''}.`, robots: { index: indexingAllowed(), follow: indexingAllowed() } }
}

export default async function PublicProPage({ params }: Props) {
  const { handle } = await params
  const { pro, user, refs } = await load(handle)
  if (!pro) notFound()
  if (user) redirect(`/dashboard/pro/${pro.id}`)   // signed-in people get the full page with the booking calendar
  const first = String(pro.full_name || '').split(' ')[0]
  const next = encodeURIComponent(`/dashboard/pro/${pro.id}`)
  // Structured data so search engines can show the Pro as a local service. Ratings only appear when there are real reviews.
  const ld: any = { '@context': 'https://schema.org', '@type': 'Service', name: `Help from ${pro.full_name}`, serviceType: Array.isArray(pro.services) ? pro.services.slice(0, 6).map((x: any) => displayName(String(x))) : undefined,
    provider: { '@type': 'Person', name: pro.full_name, image: pro.avatar_url || undefined }, areaServed: pro.city ? { '@type': 'City', name: pro.city } : undefined }
  if (pro.rating && Number(pro.review_count) >= 3) ld.aggregateRating = { '@type': 'AggregateRating', ratingValue: Number(pro.rating).toFixed(1), reviewCount: Number(pro.review_count) }
  return (
    <main className="min-h-dvh bg-canvas">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12 space-y-6">
        <header className="bg-surface border border-line rounded-3xl p-6 sm:p-8 flex gap-5 items-start">
          <div className="h-24 w-24 rounded-full bg-sage-soft overflow-hidden flex items-center justify-center text-3xl font-semibold text-matcha shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {pro.avatar_url ? <img src={pro.avatar_url} alt={pro.full_name} className="h-full w-full object-cover" /> : String(pro.full_name || 'P')[0]}
          </div>
          <div className="min-w-0">
            <h1 className="text-3xl font-semibold">{pro.full_name}</h1>
            <p className="text-sm text-muted mt-1">{[pro.city, pro.years_experience ? `${pro.years_experience}+ years` : null, pro.hourly_rate ? `$${pro.hourly_rate}/hr` : null].filter(Boolean).join(' · ')}</p>
            <p className="mt-2 text-sm font-medium text-matcha">✓ ID and background checked</p>
            {pro.rating && <p className="mt-1 text-sm">{'★'} {Number(pro.rating).toFixed(1)} <span className="text-muted">({pro.review_count} reviews)</span></p>}
          </div>
        </header>

        {pro.bio && <section className="bg-surface border border-line rounded-3xl p-6"><h2 className="font-semibold mb-2">About {first}</h2><p className="text-sm leading-relaxed whitespace-pre-line">{pro.bio}</p></section>}
        {Array.isArray(pro.services) && pro.services.length > 0 && <section className="bg-surface border border-line rounded-3xl p-6"><h2 className="font-semibold mb-3">Services</h2><div className="flex flex-wrap gap-2">{pro.services.map((s: string) => <span key={s} className="bg-sage-soft text-matcha text-sm font-medium px-3 py-1 rounded-full">{displayName(s)}</span>)}</div></section>}
        {pro.intro_video_url && <a href={pro.intro_video_url} target="_blank" rel="noopener noreferrer" className="block bg-surface border border-line rounded-3xl p-5 font-semibold text-matcha hover:bg-surface-subtle">▶ Watch a short intro from {first}</a>}

        <section className="bg-sage-soft rounded-3xl p-6 text-center">
          <h2 className="text-xl font-semibold">Book {first}</h2>
          <p className="text-sm text-muted mt-1">Create a free account to see their open times and send a request.</p>
          <div className="flex justify-center gap-3 mt-4">
            <Link href={`/signup?next=${next}`} className="bg-matcha text-matcha-foreground font-semibold px-6 py-3 rounded-full">Sign up free</Link>
            <Link href={`/login?next=${next}`} className="border border-line bg-surface font-semibold px-6 py-3 rounded-full">Log in</Link>
          </div>
        </section>

        {refs.length > 0 && <section className="bg-surface border border-line rounded-3xl p-6"><h2 className="font-semibold mb-3">References</h2>
          <ul className="space-y-4">{refs.map((r, i) => <li key={i} className="text-sm"><p>“{r.body}”</p><p className="text-muted mt-1">{r.ref_name}, {r.relationship}</p></li>)}</ul>
          <p className="text-xs text-muted mt-3">Written by past employers and chosen by the Pro. Not verified by Matcha Home.</p></section>}
        {Array.isArray(pro.reviews) && pro.reviews.length > 0 && <section className="bg-surface border border-line rounded-3xl p-6"><h2 className="font-semibold mb-3">Reviews from Matcha Home families</h2>
          <ul className="space-y-4">{pro.reviews.map((r: any, i: number) => <li key={i} className="text-sm"><p className="font-medium">{'★'.repeat(r.rating)} <span className="font-normal text-muted">{r.name}</span></p><p className="mt-1">{r.comment}</p></li>)}</ul></section>}
        <p className="text-center text-xs text-muted">Matcha Home connects families with independent Pros. Pros are independent contractors, not employees. <Link href="/" className="underline">matchahome.com</Link></p>
      </div>
    </main>
  )
}
