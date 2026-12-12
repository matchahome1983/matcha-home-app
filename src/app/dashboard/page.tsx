'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import ProCard from '@/components/pro-card'
import { IconCalendar, IconChat, IconChevron, IconSearch } from '@/components/icons'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import { addDays, dayLabel, formatTimeMs, weekdayName, ymdInTz } from '@/lib/scheduling'

const TIMES = ['Morning', 'Afternoon', 'Evening']

function Row({ title, href, cards, empty }: { title: string; href?: string; cards: ProCardData[] | null; empty?: string }) {
  return (
    <section>
      <div className="flex items-end justify-between mb-4">
        <h2 className="text-2xl font-semibold">{title}</h2>
        {href && <Link href={href} className="text-sm font-semibold text-matcha hover:underline">View all</Link>}
      </div>
      {cards === null ? <div className="scroll-row"><div className="skeleton h-80 w-72 shrink-0" /><div className="skeleton h-80 w-72 shrink-0" /><div className="skeleton h-80 w-72 shrink-0" /></div>
        : cards.length === 0 ? <p className="text-sm text-muted bg-surface border border-line rounded-2xl p-6">{empty}</p>
        : <div className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0 pb-2">{cards.map(c => <ProCard key={c.id} c={c} className="w-[280px] shrink-0" />)}</div>}
    </section>
  )
}

export default function DashboardPage() {
  const supabase = createClient()
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [now, setNow] = useState<ProCardData[] | null>(null)
  const [circle, setCircle] = useState<ProCardData[] | null>(null)
  const [neighbors, setNeighbors] = useState<ProCardData[] | null>(null)
  const [next, setNext] = useState<any>(null)
  const [pending, setPending] = useState(0)
  const [service, setService] = useState('')
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [services, setServices] = useState<string[]>([])

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(me)
      const isPro = me?.role === 'pro'
      const bk = await supabase.from('bookings').select('id, start_time, status, client_id, pro_id').eq(isPro ? 'pro_id' : 'client_id', user.id)
        .in('status', ['pending', 'confirmed']).gte('start_time', new Date(Date.now() - 3600000).toISOString()).order('start_time').limit(1)
      const b = bk.data?.[0]
      if (b) { const { data: o } = await supabase.from('profiles').select('full_name').eq('id', isPro ? b.client_id : b.pro_id).single(); setNext({ ...b, who: o?.full_name }) }
      if (isPro) {
        const { count } = await supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('pro_id', user.id).eq('status', 'pending')
        setPending(count || 0); return
      }
      const nowCards = await loadProCards(supabase, { availableNow: true, limit: 8 }); setNow(nowCards)
      const { data: cm } = await supabase.from('circle_members').select('pro_id').eq('client_id', user.id)
      setCircle(await loadProCards(supabase, { ids: (cm || []).map((r: any) => r.pro_id) }))
      const { data: rc } = await supabase.from('circle_recommendations').select('pro_id')
      const mine = new Set((cm || []).map((r: any) => r.pro_id))
      setNeighbors(await loadProCards(supabase, { ids: [...new Set<string>((rc || []).map((r: any) => r.pro_id))].filter(id => !mine.has(id)) }))
      const all = await loadProCards(supabase, { limit: 40 })
      setServices([...new Set(all.flatMap(c => c.services))].sort())
    }
    load()
  }, [])

  const isPro = profile?.role === 'pro'
  const first = profile?.full_name?.split(' ')[0]
  const today = ymdInTz(Date.now())
  const days = Array.from({ length: 7 }, (_, i) => { const d = addDays(today, i); return { v: weekdayName(d), l: dayLabel(d, today) } })
  const when = next ? `${dayLabel(ymdInTz(Date.parse(next.start_time)), today)} · ${formatTimeMs(Date.parse(next.start_time))}` : ''
  const go = (e: React.FormEvent) => {
    e.preventDefault()
    const p = new URLSearchParams(); if (service) p.set('service', service); if (day) p.set('day', day); if (time) p.set('time', time)
    router.push(`/dashboard/search${p.toString() ? `?${p}` : ''}`)
  }
  const field = 'w-full bg-transparent px-4 py-3.5 text-[15px] focus:outline-none focus:bg-surface-subtle'

  if (profile && isPro) return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div><p className="text-sm text-muted">Welcome back</p><h1 className="text-3xl sm:text-4xl font-semibold">{first}</h1></div>
      {next && <Link href={`/dashboard/bookings/${next.id}`} className="flex items-center justify-between bg-surface border border-line rounded-2xl p-5 hover:shadow-md">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-matcha">Next booking</p><p className="font-semibold mt-1">{when}{next.who ? ` with ${next.who}` : ''}</p></div><IconChevron className="text-muted" /></Link>}
      <div className="grid sm:grid-cols-2 gap-4">
        {[['/dashboard/requests', IconCalendar, pending ? `${pending} request${pending > 1 ? 's' : ''} waiting` : 'Requests', 'Accept or decline bookings'], ['/dashboard/availability', IconCalendar, 'Your schedule', 'Set hours and Available now'], ['/dashboard/messages', IconChat, 'Messages', 'Talk to families'], ['/dashboard/bookings', IconCalendar, 'Bookings', 'Upcoming and past']].map(([href, Icon, t, s]: any) => (
          <Link key={href} href={href} className="bg-surface border border-line rounded-2xl p-5 hover:shadow-md flex items-start gap-4"><span className="w-11 h-11 rounded-xl bg-sage-soft text-matcha flex items-center justify-center"><Icon /></span><span><span className="block font-semibold">{t}</span><span className="text-sm text-muted">{s}</span></span></Link>))}
      </div>
    </div>
  )

  return (
    <div className="space-y-12">
      <section className="rounded-3xl bg-sage-soft px-5 py-10 sm:px-12 sm:py-16 text-center">
        <p className="text-sm font-medium text-matcha">{first ? `Hi ${first}` : 'Welcome'}</p>
        <h1 className="text-3xl sm:text-5xl font-semibold mt-2 max-w-2xl mx-auto leading-tight">Find trusted help for your home</h1>
        <form onSubmit={go} className="mt-8 mx-auto max-w-4xl bg-surface border border-line rounded-2xl shadow-sm grid sm:grid-cols-[1.3fr_1fr_1fr_auto] sm:items-stretch overflow-hidden text-left">
          <label className="sr-only" htmlFor="hs">Service</label>
          <select id="hs" value={service} onChange={e => setService(e.target.value)} className={`${field} sm:border-r border-b sm:border-b-0 border-line`}><option value="">Any service</option>{services.map(s => <option key={s}>{s}</option>)}</select>
          <label className="sr-only" htmlFor="hd">Day</label>
          <select id="hd" value={day} onChange={e => setDay(e.target.value)} className={`${field} sm:border-r border-b sm:border-b-0 border-line`}><option value="">Any day</option>{days.map(d => <option key={d.v + d.l} value={d.v}>{d.l}</option>)}</select>
          <label className="sr-only" htmlFor="ht">Time</label>
          <select id="ht" value={time} onChange={e => setTime(e.target.value)} className={`${field} border-b sm:border-b-0 border-line`}><option value="">Any time</option>{TIMES.map(t => <option key={t}>{t}</option>)}</select>
          <button className="bg-matcha hover:bg-matcha-strong text-matcha-foreground font-semibold px-8 py-3.5 flex items-center justify-center gap-2"><IconSearch className="w-4 h-4" />Let’s go</button>
        </form>
      </section>

      {next && <Link href={`/dashboard/bookings/${next.id}`} className="flex items-center justify-between bg-surface border border-line rounded-2xl p-5 hover:shadow-md">
        <div><p className="text-xs font-semibold uppercase tracking-wide text-matcha">Your next booking</p><p className="font-semibold mt-1">{when}{next.who ? ` with ${next.who}` : ''}</p></div><IconChevron className="text-muted" /></Link>}

      <Row title="Available now" href="/dashboard/search?now=1" cards={now} empty="No Pros are available right now. Browse all Pros to see openings later today." />
      <Row title="Your Circle" href="/dashboard/circle" cards={circle} empty="Tap the heart on any Pro to save them here and book again in two taps." />
      {(neighbors === null || neighbors.length > 0) && <Row title="Recommended by your neighbors" href="/dashboard/neighbors" cards={neighbors} />}
    </div>
  )
}
