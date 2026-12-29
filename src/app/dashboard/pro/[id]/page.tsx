import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import AddToCircleButton from './add-to-circle-button'
import { replyText } from '@/lib/pro-data'
import TrackView from '@/components/track-view'
import PriceEstimate from '@/components/price-estimate'
import AvailabilityCalendar from './availability-calendar'
import SafetyActions from '@/components/safety-actions'
import { ServiceIcon, slugFromLabel } from '@/components/service-icon'
import { IconClock, IconPin, IconStar } from '@/components/icons'
import { hasPlus, isHidden } from '@/lib/plans'
import { Busy, HORIZON_DAYS, estimateArrival, getCoords, hoursByDay } from '@/lib/scheduling'

const BADGES: Record<string, string> = { id: 'ID verified', background: 'Background checked', livescan: 'LiveScan', cpr: 'CPR certified', references: 'References checked' }
const one = (x: any) => (Array.isArray(x) ? x[0] : x)
// "9:00 AM–5:00 PM, 5:00 PM–9:00 PM" becomes "9:00 AM–9:00 PM"
function mergeHours(h: string): string {
  const out: string[][] = []
  for (const part of h.split(/,\s*/)) {
    const p = part.split('–').map((x) => x.trim())
    if (p.length === 2 && out.length && out[out.length - 1].length === 2 && out[out.length - 1][1] === p[0]) out[out.length - 1][1] = p[1]
    else out.push(p)
  }
  return out.map((p) => p.join('–')).join(', ')
}

export default async function ProProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ slot?: string; duration?: string; people?: string }> }) {
  const { id } = await params
  const { slot, duration, people } = await searchParams
  const supabase = await createClient()

  const { data: pro } = await supabase.from('pro_public').select('*').eq('id', id).eq('role', 'pro').single()
  if (!pro) notFound()
  if (isHidden(pro)) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <h1 className="text-2xl font-semibold">{pro.full_name} is taking a break</h1>
        <p className="text-muted mt-2">They are not accepting bookings right now. Check back soon.</p>
        <Link href="/dashboard/search" className="inline-block mt-4 text-sm font-semibold text-matcha">Find other Pros</Link>
      </div>
    )
  }

  const { data: { user } } = await supabase.auth.getUser()
  let me: any = null
  if (user) me = (await supabase.from('profiles').select('*').eq('id', user.id).single()).data

  // Lite families chat once they have asked for or booked a visit; Plus can ask questions first.
  let canMessage = !user || me?.role !== 'client' || hasPlus(me)
  if (!canMessage && user) {
    const [b, r] = await Promise.all([
      supabase.from('bookings').select('id', { head: true, count: 'exact' }).eq('client_id', user.id).eq('pro_id', pro.id),
      supabase.from('booking_requests').select('id', { head: true, count: 'exact' }).eq('client_id', user.id).eq('pro_id', pro.id),
    ])
    canMessage = (b.count || 0) + (r.count || 0) > 0
  }

  let services: string[] = []
  for (const sel of ['service_name, services(name)', 'services(name)', 'service_name']) {
    const r = await supabase.from('pro_services').select(sel).eq('pro_id', pro.id)
    if (!r.error) { services = [...new Set<string>((r.data || []).map((s: any) => s.service_name || one(s.services)?.name).filter(Boolean))]; break }
  }
  const { data: rateRows } = await supabase.from('pro_services').select('service_name, rates').eq('pro_id', pro.id)
  const rates: Record<string, Record<string, string>> = Object.fromEntries((rateRows || []).filter((r: any) => r.service_name).map((r: any) => [r.service_name, r.rates || {}]))
  const { data: certs } = await supabase.from('pro_certifications').select('certifications(name)').eq('pro_id', pro.id)
  if (user && user.id !== pro.id) await supabase.rpc('record_profile_view', { p_pro: pro.id })
  const full = await supabase.rpc('pro_reviews_full', { p_pro: pro.id })
  const { data: reviews } = full.error ? await supabase.rpc('get_pro_reviews', { pro: pro.id }) : { data: full.data }
  const { data: extraRows } = await supabase.rpc('pro_extras', { p_pro: pro.id })
  const extra = (extraRows as any[] | null)?.[0]
  const { data: refRows } = await supabase.rpc('pro_references_public', { p_pro: pro.id })
  const { data: topRows } = await supabase.rpc('top_pros', { p_ids: [pro.id] })
  const isTop = !!topRows?.length
  const { data: trustRows } = await supabase.rpc('pro_trust_stats', { p_pro_ids: [pro.id] })
  const trust = (trustRows as any[] | null)?.[0]
  const { data: avgRating } = await supabase.rpc('get_average_rating', { pro_id: pro.id })
  const { data: availability } = await supabase.from('availability').select('day_of_week, start_time, end_time').eq('pro_id', pro.id)
  const { data: ver } = await supabase.rpc('pro_verifications', { p_pro_ids: [pro.id] })
  const badges = [...new Set<string>((ver || []).map((v: any) => BADGES[v.kind]).filter(Boolean))]
  const { data: neighborCount } = user ? await supabase.rpc('pro_neighbor_stats', { p_pro: pro.id }) : { data: 0 }

  const nowMs = Date.now()
  const { data: busyRows, error: busyErr } = await supabase.rpc('get_pro_busy_times', {
    p_pro_id: pro.id, p_from: new Date(nowMs - 86400000).toISOString(), p_to: new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString(),
  })
  if (busyErr) console.error('get_pro_busy_times failed (run the database files):', busyErr.message)
  const busy: Busy[] = (busyRows || []).map((b: any) => ({ start: b.start_time, end: b.end_time }))
  const eta = pro.available_now ? estimateArrival({ pro: getCoords(pro), client: getCoords(me), busy, nowMs }) : null
  const rating = avgRating ? Number(avgRating) : null
  const prefs: string[] = Array.isArray(pro.preferences) ? pro.preferences : []
  const card = 'bg-surface border border-line rounded-3xl p-6'
  const hours = hoursByDay(availability || [])
  const first = pro.full_name?.split(' ')[0] || 'this Pro'

  // Mobile order: profile, booking tools, then details. Desktop: details on the left, booking tools sticky on the right.
  return (
    <div className="max-w-6xl mx-auto grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-x-8 lg:items-start">
      <section className={`${card} min-w-0 lg:col-start-1`}>
        <div className="flex items-start gap-4 sm:gap-5">
          <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-full bg-sage-soft overflow-hidden flex items-center justify-center text-3xl font-semibold text-matcha shrink-0">
            {pro.avatar_url ? <Image src={pro.avatar_url} alt={pro.full_name || ''} fill sizes="96px" className="object-cover" /> : (pro.full_name || 'P')[0]}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="text-2xl sm:text-3xl font-semibold truncate">{pro.full_name}</h1>
            <p className="text-muted flex items-center gap-1.5 mt-1"><IconPin className="w-4 h-4 shrink-0" />{pro.city || 'Local'}</p>
            {pro.hourly_rate ? <p className="font-semibold mt-0.5">${pro.hourly_rate}<span className="text-muted font-normal">/hr</span></p> : null}
            <div className="flex items-center gap-2 mt-2 text-sm">
              {rating ? (<><span className="text-matcha flex">{[1, 2, 3, 4, 5].map(i => <IconStar key={i} className={`w-4 h-4 ${i <= Math.round(rating) ? '' : 'opacity-25'}`} />)}</span><span className="font-medium">{rating.toFixed(1)}</span><span className="text-muted">({reviews?.length || 0} reviews)</span></>) : <span className="text-muted">New on Matcha Home</span>}
            </div>
            {trust && (trust.completed_visits > 0) && <p className="text-sm mt-1.5">{trust.completed_visits} finished visit{trust.completed_visits > 1 ? 's' : ''}{trust.repeat_families > 0 ? ` · ${trust.repeat_families} ${trust.repeat_families > 1 ? 'families' : 'family'} booked again` : ''}</p>}
          </div>
        </div>
        <div className="flex flex-wrap gap-2 mt-4">
          {pro.available_now && <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full"><span className="w-2 h-2 bg-green-600 rounded-full" />Available now</span>}
          {badges.map(b => <span key={b} className="bg-sage-soft text-matcha text-xs font-semibold px-3 py-1 rounded-full">✓ {b}</span>)}
          {Number(neighborCount) > 0 && <span className="bg-sage-soft text-matcha text-xs font-semibold px-3 py-1 rounded-full">Recommended by {neighborCount} neighbor{Number(neighborCount) > 1 ? 's' : ''}</span>}
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-1 mt-4 text-sm text-muted">
          {replyText(extra?.reply_minutes) && <span>⚡ {replyText(extra?.reply_minutes)}</span>}
          {isTop && <span className="font-semibold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">★ Top Pro</span>}
          {pro.years_experience ? <span>{pro.years_experience}+ years of experience</span> : null}
          {pro.families_helped ? <span>Helped {pro.families_helped} families</span> : null}
        </div>
        {pro.bio && <p className="mt-4 leading-relaxed">{pro.bio}</p>}
        <div className="flex flex-wrap gap-3 mt-5">
          {canMessage
            ? <Link href={`/dashboard/messages?with=${pro.id}`} className="inline-block border border-matcha text-matcha font-semibold px-5 py-2 rounded-full text-sm">Message {first}</Link>
            : <Link href="/dashboard/plus" className="inline-block border border-line text-muted font-medium px-5 py-2 rounded-full text-sm" title="Plus lets you ask questions before you book">Message {first} · Plus</Link>}
          <AddToCircleButton proId={pro.id} isPlus={hasPlus(me)} />
        </div>
      </section>

      <aside id="book" className="scroll-mt-24 min-w-0 lg:col-start-2 lg:row-start-1 lg:row-span-3 lg:sticky lg:top-24">
        <PriceEstimate proId={id} />
        <AvailabilityCalendar
          proId={pro.id}
          availability={availability || []}
          busy={busy}
          busyLoadFailed={!!busyErr}
          serverNow={nowMs}
          availableNow={!!pro.available_now}
          eta={eta}
          isPlus={hasPlus(me)}
          initialSlot={slot ? Number(slot) : undefined}
          initialDuration={duration ? Number(duration) * 60 : undefined}
          defaultNotes={people ? `Children: ${String(people).slice(0, 2)}` : ''}
          services={Object.keys(rates)}
          rates={rates}
        />
      </aside>

      <div className="space-y-6 min-w-0 lg:col-start-1">
        {(services.length > 0 || prefs.length > 0 || (certs && certs.length > 0)) && (
          <section className={`${card} space-y-5`}>
            {services.length > 0 && <div><h2 className="font-semibold mb-3">Services</h2><div className="flex flex-wrap gap-2">{services.map(s => <span key={s} className="inline-flex items-center gap-1.5 bg-sage-soft text-matcha text-sm px-3 py-1 rounded-full"><ServiceIcon slug={slugFromLabel(s)} size={16} />{s}</span>)}</div></div>}
            {prefs.length > 0 && <div><h2 className="font-semibold mb-3">Good to know</h2><div className="flex flex-wrap gap-2">{prefs.map(s => <span key={s} className="border border-line text-sm px-3 py-1 rounded-full">{s}</span>)}</div></div>}
            {certs && certs.length > 0 && <div><h2 className="font-semibold mb-3">Certifications</h2><div className="flex flex-wrap gap-2">{certs.map((c: any) => <span key={one(c.certifications)?.name} className="bg-blue-50 text-blue-800 text-sm px-3 py-1 rounded-full">{one(c.certifications)?.name}</span>)}</div></div>}
          </section>
        )}

        <section className={card}>
          <details>
            <summary className="font-semibold flex items-center gap-2 cursor-pointer"><IconClock className="w-4 h-4" />Weekly hours <span className="text-sm font-normal text-muted">(tap to see)</span></summary>
            {hours.length ? (
              <dl className="text-sm divide-y divide-line mt-3">{hours.map(([d, h]) => <div key={d} className="flex justify-between gap-4 py-2"><dt className="font-medium">{d}</dt><dd className="text-muted text-right">{mergeHours(h)}</dd></div>)}</dl>
            ) : <p className="text-sm text-muted mt-3">This Pro has not set weekly hours yet.</p>}
          </details>
        </section>

        <section className={card}>
          <h2 className="font-semibold mb-4">Reviews</h2>
          {reviews && reviews.length > 0 ? reviews.map((r: any, i: number) => (
            <div key={i} className="border-b border-line last:border-0 py-3">
              <p className="font-medium">{r.rating}/5 · {r.reviewer_name}</p>
              {r.comment && <p className="text-sm text-muted mt-1">{r.comment}</p>}
              {r.pro_reply && <div className="mt-2 ml-4 pl-3 border-l-2 border-matcha/40"><p className="text-xs font-semibold text-matcha">Reply from {first}</p><p className="text-sm mt-0.5">{r.pro_reply}</p></div>}
            </div>
          )) : <p className="text-sm text-muted">No reviews yet. Reviews appear after a completed booking.</p>}
        </section>

        {extra?.intro_video_url && <a href={extra.intro_video_url} target="_blank" rel="noopener noreferrer" className={`${card} block font-semibold text-matcha hover:bg-surface-subtle`}>▶ Watch a short intro from {first}</a>}

        {refRows && refRows.length > 0 && (
          <section className={card}>
            <h2 className="font-semibold mb-3">References</h2>
            <ul className="space-y-4">{refRows.map((r: any, i: number) => <li key={i} className="text-sm"><p>“{r.body}”</p><p className="text-muted mt-1">{r.ref_name}, {r.relationship}</p></li>)}</ul>
            <p className="text-xs text-muted mt-3">Written by past employers and chosen by the Pro. Not verified by Matcha Home.</p>
          </section>
        )}

        <p className="text-xs text-muted px-1">Want to know how we vet Pros? Read the <Link href="/dashboard/safety" className="underline">Safety Center</Link>.</p>

        {user && user.id !== pro.id && <SafetyActions userId={pro.id} userName={pro.full_name} />}
      </div>

      <TrackView id={pro.id} />
      {/* Phones only: a button that follows the scroll and jumps to booking */}
      <a href="#book" className="lg:hidden fixed left-4 right-4 bottom-20 z-30 text-center bg-matcha text-matcha-foreground font-semibold py-3 rounded-full shadow-lg">Book {first}</a>
    </div>
  )
}
