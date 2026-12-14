import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import AddToCircleButton from './add-to-circle-button'
import PriceEstimate from '@/components/price-estimate'
import AvailabilityCalendar from './availability-calendar'
import SafetyActions from '@/components/safety-actions'
import { IconClock, IconPin, IconStar } from '@/components/icons'
import { hasPlus, isHidden } from '@/lib/plans'
import { Busy, HORIZON_DAYS, estimateArrival, getCoords, hoursByDay } from '@/lib/scheduling'

const BADGES: Record<string, string> = { id: 'ID verified', background: 'Background checked', livescan: 'LiveScan', cpr: 'CPR certified', references: 'References checked' }
const one = (x: any) => (Array.isArray(x) ? x[0] : x)

export default async function ProProfilePage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ slot?: string; duration?: string; people?: string }> }) {
  const { id } = await params
  const { slot, duration, people } = await searchParams
  const supabase = await createClient()

  const { data: pro } = await supabase.from('profiles').select('*').eq('id', id).eq('role', 'pro').single()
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

  let services: string[] = []
  for (const sel of ['service_name, services(name)', 'services(name)', 'service_name']) {
    const r = await supabase.from('pro_services').select(sel).eq('pro_id', pro.id)
    if (!r.error) { services = [...new Set<string>((r.data || []).map((s: any) => s.service_name || one(s.services)?.name).filter(Boolean))]; break }
  }
  const { data: certs } = await supabase.from('pro_certifications').select('certifications(name)').eq('pro_id', pro.id)
  const { data: reviews } = await supabase.rpc('get_pro_reviews', { pro: pro.id })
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

  return (
    <div className="max-w-6xl mx-auto lg:grid lg:grid-cols-[1fr_400px] lg:gap-8 lg:items-start">
      <div className="space-y-6 min-w-0">
        <section className={card}>
          <div className="flex items-start gap-5">
            <div className="relative w-24 h-24 rounded-full bg-sage-soft overflow-hidden flex items-center justify-center text-3xl font-semibold text-matcha shrink-0">
              {pro.avatar_url ? <Image src={pro.avatar_url} alt={pro.full_name || ''} fill sizes="96px" className="object-cover" /> : (pro.full_name || 'P')[0]}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-semibold truncate">{pro.full_name}</h1>
                  <p className="text-muted flex items-center gap-1.5 mt-1"><IconPin className="w-4 h-4" />{pro.city || 'Local'}{pro.hourly_rate ? ` · $${pro.hourly_rate}/hr` : ''}</p>
                </div>
                <AddToCircleButton proId={pro.id} />
              </div>
              <div className="flex items-center gap-2 mt-2 text-sm">
                {rating ? (<><span className="text-matcha flex">{[1, 2, 3, 4, 5].map(i => <IconStar key={i} className={`w-4 h-4 ${i <= Math.round(rating) ? '' : 'opacity-25'}`} />)}</span><span className="font-medium">{rating.toFixed(1)}</span><span className="text-muted">({reviews?.length || 0} reviews)</span></>) : <span className="text-muted">New on Matcha Home</span>}
              </div>
              <div className="flex flex-wrap gap-2 mt-3">
                {pro.available_now && <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-800 text-xs font-semibold px-3 py-1 rounded-full"><span className="w-2 h-2 bg-green-600 rounded-full" />Available now</span>}
                {badges.map(b => <span key={b} className="bg-sage-soft text-matcha text-xs font-semibold px-3 py-1 rounded-full">✓ {b}</span>)}
                {Number(neighborCount) > 0 && <span className="bg-sage-soft text-matcha text-xs font-semibold px-3 py-1 rounded-full">Recommended by {neighborCount} neighbor{Number(neighborCount) > 1 ? 's' : ''}</span>}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-1 mt-5 text-sm text-muted">
            {pro.years_experience ? <span>{pro.years_experience}+ years of experience</span> : null}
            {pro.families_helped ? <span>Helped {pro.families_helped} families</span> : null}
          </div>
          {pro.bio && <p className="mt-4 leading-relaxed">{pro.bio}</p>}
          <Link href={`/dashboard/messages?with=${pro.id}`} className="inline-block mt-5 border border-matcha text-matcha font-semibold px-5 py-2 rounded-full text-sm">Message {pro.full_name?.split(' ')[0]}</Link>
        </section>

        {(services.length > 0 || prefs.length > 0 || (certs && certs.length > 0)) && (
          <section className={`${card} space-y-5`}>
            {services.length > 0 && <div><h2 className="font-semibold mb-3">Services</h2><div className="flex flex-wrap gap-2">{services.map(s => <span key={s} className="bg-sage-soft text-matcha text-sm px-3 py-1 rounded-full">{s}</span>)}</div></div>}
            {prefs.length > 0 && <div><h2 className="font-semibold mb-3">Good to know</h2><div className="flex flex-wrap gap-2">{prefs.map(s => <span key={s} className="border border-line text-sm px-3 py-1 rounded-full">{s}</span>)}</div></div>}
            {certs && certs.length > 0 && <div><h2 className="font-semibold mb-3">Certifications</h2><div className="flex flex-wrap gap-2">{certs.map((c: any) => <span key={one(c.certifications)?.name} className="bg-blue-50 text-blue-800 text-sm px-3 py-1 rounded-full">{one(c.certifications)?.name}</span>)}</div></div>}
          </section>
        )}

        <section className={card}>
          <h2 className="font-semibold mb-3 flex items-center gap-2"><IconClock className="w-4 h-4" />Weekly hours</h2>
          {hoursByDay(availability || []).length ? (
            <dl className="text-sm divide-y divide-line">{hoursByDay(availability || []).map(([d, h]) => <div key={d} className="flex justify-between gap-4 py-2"><dt className="font-medium">{d}</dt><dd className="text-muted text-right">{h}</dd></div>)}</dl>
          ) : <p className="text-sm text-muted">This Pro has not set weekly hours yet.</p>}
        </section>

        <section className={card}>
          <h2 className="font-semibold mb-4">Reviews</h2>
          {reviews && reviews.length > 0 ? reviews.map((r: any, i: number) => (
            <div key={i} className="border-b border-line last:border-0 py-3">
              <p className="font-medium">{r.rating}/5 · {r.reviewer_name}</p>
              {r.comment && <p className="text-sm text-muted mt-1">{r.comment}</p>}
            </div>
          )) : <p className="text-sm text-muted">No reviews yet. Reviews appear after a completed booking.</p>}
        </section>

        {user && user.id !== pro.id && <SafetyActions userId={pro.id} userName={pro.full_name} />}
      </div>

      <aside className="mt-6 lg:mt-0 lg:sticky lg:top-24">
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
        />
      </aside>
    </div>
  )
}
