'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import ProCard from '@/components/pro-card'
import SearchBar from '@/components/search-bar'
import AvailableNowToggle from '@/components/available-now-toggle'
import { IconCalendar, IconChat, IconChevron } from '@/components/icons'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import { useEffectiveRole } from '@/lib/view-as'
import { hasPlus } from '@/lib/plans'
import { getPeople } from '@/lib/people'
import LoyaltyCard from '@/components/loyalty-card'
import ProSetupCard from '@/components/pro-setup-card'
import ReviewPrompt from '@/components/review-prompt'
import SpotlightRow from '@/components/spotlight-row'
import PartnerCard from '@/components/partner-card'
import RecentPros from '@/components/recent-pros'
import { ServiceIcon, slugFromLabel } from '@/components/service-icon'
import GetStartedCard from '@/components/get-started-card'
import { displayName } from '@/lib/services'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

function Row({ title, href, cards, empty }: { title: string; href?: string; cards: ProCardData[] | null; empty?: string }) {
  return (
    <section>
      <div className="flex items-end justify-between mb-4"><h2 className="text-2xl font-semibold">{title}</h2>{href && <Link href={href} className="text-sm font-semibold text-matcha hover:underline">View all</Link>}</div>
      {cards === null ? <div className="scroll-row"><div className="skeleton h-96 w-72 shrink-0" /><div className="skeleton h-96 w-72 shrink-0" /><div className="skeleton h-96 w-72 shrink-0" /></div>
        : cards.length === 0 ? <p className="text-sm text-muted bg-surface border border-line rounded-2xl p-6">{empty}</p>
        : <div className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0 pb-2">{cards.map(c => <ProCard key={c.id} c={c} className="w-[285px] shrink-0" />)}</div>}
    </section>
  )
}

export default function DashboardPage() {
  const supabase = createClient()
  const [profile, setProfile] = useState<any>(null)
  const [now, setNow] = useState<ProCardData[] | null>(null)
  const [circle, setCircle] = useState<ProCardData[] | null>(null)
  const [neighbors, setNeighbors] = useState<ProCardData[] | null>(null)
  const [services, setServices] = useState<string[]>([])
  const [next, setNext] = useState<any>(null)
  const [pending, setPending] = useState(0)
  const role = useEffectiveRole(profile)
  const isPro = role === 'pro'

  useEffect(() => {
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(me)
      const col = me?.role === 'pro' ? 'pro_id' : 'client_id'
      const bk = await supabase.from('bookings').select('id, start_time, status, client_id, pro_id').eq(col, user.id).in('status', ['pending', 'confirmed'])
        .gte('start_time', new Date(Date.now() - 3600000).toISOString()).order('start_time').limit(1)
      const b = bk.data?.[0]
      if (b) { const oid = col === 'pro_id' ? b.client_id : b.pro_id; const o = (await getPeople(supabase, [oid]))[oid]; setNext({ ...b, who: o?.full_name }) }
      if (me?.role === 'pro') {
        const { count } = await supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('pro_id', user.id).eq('status', 'pending'); setPending(count || 0)
      }
      setNow(await loadProCards(supabase, { availableNow: true, limit: 8 }))
      const { data: cm } = await supabase.from('circle_members').select('pro_id').eq('client_id', user.id)
      setCircle(await loadProCards(supabase, { ids: (cm || []).map((r: any) => r.pro_id) }))
      const { data: rc } = await supabase.from('circle_recommendations').select('pro_id')
      const mine = new Set((cm || []).map((r: any) => r.pro_id))
      setNeighbors(await loadProCards(supabase, { ids: [...new Set<string>((rc || []).map((r: any) => r.pro_id))].filter(id => !mine.has(id)) }))
      const all = await loadProCards(supabase, { limit: 60 })
      setServices([...new Set(all.flatMap(c => c.services))].sort())
    })()
  }, [])

  const first = profile?.full_name?.split(' ')[0]
  const today = ymdInTz(Date.now())
  const when = next ? `${dayLabel(ymdInTz(Date.parse(next.start_time)), today)} · ${formatTimeMs(Date.parse(next.start_time))}` : ''
  const nextCard = next && (
    <Link href={`/dashboard/bookings/${next.id}`} className="flex items-center justify-between bg-surface border border-line rounded-2xl p-5 hover:shadow-md">
      <div><p className="text-xs font-semibold uppercase tracking-wide text-matcha">Your next booking</p><p className="font-semibold mt-1">{when}{next.who ? ` with ${next.who}` : ''}</p></div><IconChevron className="text-muted" />
    </Link>
  )

  if (profile && isPro) return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div><p className="text-sm text-muted">Welcome back</p><h1 className="text-3xl sm:text-4xl font-semibold">{first}</h1></div>
      <div className="flex items-center justify-between gap-4 bg-surface border border-line rounded-2xl p-5">
        <div><p className="font-semibold">Available now</p><p className="text-sm text-muted">Let nearby families book you right away. Your exact location is never shared.</p></div>
        <AvailableNowToggle initialValue={!!profile.available_now} proId={profile.id} />
      </div>
      <ProSetupCard profile={profile} />
      {nextCard}
      <div className="grid sm:grid-cols-2 gap-4">
        {[['/dashboard/requests', IconCalendar, pending ? `${pending} request${pending > 1 ? 's' : ''} waiting` : 'Requests', 'Accept or decline bookings'], ['/dashboard/availability', IconCalendar, 'Your schedule', 'Set your hours'], ['/dashboard/messages', IconChat, 'Messages', 'Talk to families'], ['/dashboard/bookings', IconCalendar, 'Bookings', 'Upcoming and past'], ['/dashboard/earnings', IconCalendar, 'Earnings', 'See what you have earned'], ['/dashboard/profile', IconChat, 'My profile', 'Services and rates']].map(([href, Icon, t, s]: any) => (
          <Link key={href} href={href} className="bg-surface border border-line rounded-2xl p-5 hover:shadow-md flex items-start gap-4"><span className="w-11 h-11 rounded-xl bg-sage-soft text-matcha flex items-center justify-center"><Icon /></span><span><span className="block font-semibold">{t}</span><span className="text-sm text-muted">{s}</span></span></Link>))}
      </div>
    </div>
  )

  return (
    <div className="space-y-10">
      <ReviewPrompt />
      <section className="relative max-w-6xl mx-auto w-full rounded-[2rem] bg-gradient-to-br from-sage-soft via-surface to-surface-subtle border border-line px-5 sm:px-10 py-8 sm:py-12 overflow-hidden">
        <div aria-hidden className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-matcha/10 blur-3xl" />
        <p className="relative text-sm font-semibold text-matcha text-center">Granite Bay and nearby</p>
        <h1 className="relative text-3xl sm:text-5xl font-semibold text-center mt-1 mb-6 leading-tight">{first ? `Hi ${first}, who do you need today?` : 'Find trusted help for your home'}</h1>
        <div className="relative"><SearchBar services={services.length ? services : ['Childcare', 'Parent Support', 'Household', 'Errands']} /></div>
        <div className="relative flex flex-wrap justify-center gap-3 mt-5">
          <Link href="/dashboard/match" className="bg-matcha text-matcha-foreground font-semibold text-sm px-6 py-3 rounded-full shadow-sm hover:bg-matcha-strong">Match me with a Pro</Link>
          <Link href="/dashboard/search?now=1" className="bg-surface border border-line font-semibold text-sm px-6 py-3 rounded-full hover:bg-surface-subtle">Available now</Link>
        </div>
        <ul className="relative flex flex-wrap justify-center gap-x-6 gap-y-1 mt-6 text-xs sm:text-sm text-muted"><li>✓ ID and background checked Pros</li><li>✓ Real reviews from local families</li><li>✓ Safety check-in on every visit</li></ul>
      </section>
      {services.length > 0 && (
        <section aria-label="Services" className="max-w-6xl mx-auto w-full">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {services.slice(0, 8).map(s => (
              <Link key={s} href={`/dashboard/search?service=${encodeURIComponent(s)}`} className="bg-surface border border-line rounded-3xl p-4 flex items-center gap-3 hover:shadow-md hover:-translate-y-0.5 transition">
                <span className="h-11 w-11 rounded-2xl bg-sage-soft text-matcha flex items-center justify-center shrink-0"><ServiceIcon slug={slugFromLabel(s)} /></span>
                <span className="font-semibold text-sm leading-tight">{displayName(s)}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
      {nextCard}
      <GetStartedCard profile={profile} />
      <LoyaltyCard />
      <SpotlightRow />
      <RecentPros />
      <PartnerCard placement="home" suppress={!profile || hasPlus(profile)} />
      {hasPlus(profile)
        ? <Row title="Available now" href="/dashboard/search?now=1" cards={now} empty="No Pros are available right now. Search by date and time above to see openings later." />
        : <div className="bg-surface border border-line rounded-2xl p-6 flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-xl font-semibold">Available now</h2><p className="text-sm text-muted mt-1">Seeing who can come right now, and Instant Book, are part of Plus.</p></div><Link href="/dashboard/settings" className="bg-matcha text-matcha-foreground font-semibold px-5 py-2.5 rounded-full text-sm">See Plus</Link></div>}
      {hasPlus(profile) ? <>
        <Row title="Your Circle" href="/dashboard/circle" cards={circle} empty="Tap the heart on any Pro to save them here and book again in two taps." />
        {(neighbors === null || neighbors.length > 0) && <Row title="Recommended by your neighbors" href="/dashboard/neighbors" cards={neighbors} />}
      </> : profile && (
        <Link href="/dashboard/plus" className="block bg-sage-soft border border-matcha/20 rounded-3xl p-6 hover:shadow-md transition">
          <p className="text-xs font-semibold uppercase tracking-wide text-matcha">Matcha Home Plus</p>
          <h2 className="text-xl font-semibold mt-1">Keep your favorite Pros close</h2>
          <p className="text-sm text-muted mt-1">Your Circle, Neighbor Circles, messaging before you book, half-price Instant Book and no ads. See what is included →</p>
        </Link>
      )}
    </div>
  )
}
