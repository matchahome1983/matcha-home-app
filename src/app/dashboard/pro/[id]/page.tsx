import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import {
  Award,
  Briefcase,
  MapPin,
  MessageCircle,
  Star,
  Users,
} from 'lucide-react'
import AddToCircleButton from './add-to-circle-button'
import AvailabilityCalendar from './availability-calendar'
import { isHidden } from '@/lib/plans'
import SafetyActions from '@/components/safety-actions'
import { Busy, HORIZON_DAYS, estimateArrival, getCoords } from '@/lib/scheduling'

export default async function ProProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ slot?: string }>
}) {
  const { id } = await params
  const { slot } = await searchParams
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  const { data: pro } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .eq('role', 'pro')
    .single()

  if (!pro) notFound()

  if (isHidden(pro)) {
    return (
      <div className="max-w-2xl mx-auto py-16 px-4 text-center">
        <div className="bg-surface border border-line rounded-3xl p-8">
          <h1 className="font-serif text-2xl font-semibold">
            {pro.full_name} is taking a break
          </h1>
          <p className="text-sm text-muted mt-2">
            They are not accepting bookings right now. Check back soon.
          </p>
          <Link
            href="/dashboard/search"
            className="inline-block mt-5 px-5 py-2.5 rounded-full bg-matcha text-matcha-foreground text-sm font-semibold"
          >
            Find other Pros
          </Link>
        </div>
      </div>
    )
  }

  const { data: services } = await supabase
    .from('pro_services')
    .select('services(name)')
    .eq('pro_id', pro.id)

  const { data: certs } = await supabase
    .from('pro_certifications')
    .select('certifications(name)')
    .eq('pro_id', pro.id)

  const { data: reviews } = await supabase.rpc('get_pro_reviews', { pro: pro.id })
  const { data: avgRating } = await supabase.rpc('get_average_rating', {
    pro_id: pro.id,
  })

  const { data: availability } = await supabase
    .from('availability')
    .select('day_of_week, start_time, end_time')
    .eq('pro_id', pro.id)

  let isPlus = false
  let me: any = null
  if (user) {
    const { data: clientProfile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()

    me = clientProfile
    isPlus =
      clientProfile?.plan === 'plus' ||
      (!!clientProfile?.trial_ends_at &&
        new Date(clientProfile.trial_ends_at) > new Date())
  }

  const { data: neighborCount } = user
    ? await supabase.rpc('pro_neighbor_stats', { p_pro: pro.id })
    : { data: 0 }

  const nowMs = Date.now()
  const { data: busyRows, error: busyErr } = await supabase.rpc(
    'get_pro_busy_times',
    {
      p_pro_id: pro.id,
      p_from: new Date(nowMs - 86400000).toISOString(),
      p_to: new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString(),
    }
  )
  if (busyErr)
    console.error(
      'get_pro_busy_times failed (run matcha3-foundation.sql):',
      busyErr.message
    )
  const busy: Busy[] = (busyRows || []).map((b: any) => ({
    start: b.start_time,
    end: b.end_time,
  }))
  const eta = pro.available_now
    ? estimateArrival({ pro: getCoords(pro), client: getCoords(me), busy, nowMs })
    : null

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Pro Hero Profile Card */}
      <section className="bg-surface rounded-3xl p-6 border border-line shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-sage-soft flex items-center justify-center text-2xl font-serif font-semibold text-matcha overflow-hidden shrink-0 border border-line">
            {pro.avatar_url ? (
              <Image
                src={pro.avatar_url}
                alt={pro.full_name || 'Pro'}
                width={80}
                height={80}
                className="object-cover w-full h-full"
              />
            ) : (
              (pro.full_name || 'P')[0]
            )}
          </div>

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
                {pro.full_name}
              </h1>
              <p className="text-xl font-bold text-matcha tabular-nums">
                ${pro.hourly_rate}
                <span className="text-xs font-medium text-muted">/hr</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 mt-1.5 text-sm text-muted">
              {pro.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-matcha" />
                  {pro.city}
                </span>
              )}
              {avgRating && (
                <span className="inline-flex items-center gap-1 font-semibold text-ink tabular-nums">
                  <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  {Number(avgRating).toFixed(1)}
                </span>
              )}
            </div>
          </div>
        </div>

        {pro.bio && (
          <p className="mt-4 text-sm sm:text-base text-muted leading-relaxed">
            {pro.bio}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3 mt-5 pt-5 border-t border-line">
          <AddToCircleButton proId={pro.id} />
          <Link
            href={`/dashboard/messages?with=${pro.id}`}
            className="inline-flex items-center gap-2 border border-line bg-surface hover:bg-surface-subtle text-ink px-4 h-10 rounded-full text-sm font-semibold transition"
          >
            <MessageCircle className="h-4 w-4 text-matcha" />
            Message
          </Link>
        </div>
      </section>

      {/* Circle Trust Pill */}
      {Number(neighborCount) > 0 && (
        <div className="inline-flex items-center gap-2 text-xs sm:text-sm bg-sage-soft text-matcha px-4 py-2 rounded-full font-semibold">
          <Users className="h-4 w-4" />
          Recommended by {neighborCount} neighbor
          {Number(neighborCount) > 1 ? 's' : ''} in your circles
        </div>
      )}

      {/* Services & Certifications */}
      {((services && services.length > 0) || (certs && certs.length > 0)) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {services && services.length > 0 && (
            <section className="bg-surface rounded-3xl p-5 border border-line">
              <h2 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <Briefcase className="h-4 w-4 text-matcha" />
                Services
              </h2>
              <div className="flex flex-wrap gap-2">
                {services.map((s: any) => (
                  <span
                    key={s.services?.name || s.id}
                    className="bg-sage-soft text-matcha text-xs font-semibold px-3 py-1.5 rounded-full"
                  >
                    {s.services?.name}
                  </span>
                ))}
              </div>
            </section>
          )}

          {certs && certs.length > 0 && (
            <section className="bg-surface rounded-3xl p-5 border border-line">
              <h2 className="font-semibold text-sm flex items-center gap-2 mb-3">
                <Award className="h-4 w-4 text-matcha" />
                Certifications
              </h2>
              <div className="flex flex-wrap gap-2">
                {certs.map((c: any) => (
                  <span
                    key={c.certifications?.name || c.id}
                    className="bg-surface-subtle border border-line text-ink text-xs font-medium px-3 py-1.5 rounded-full"
                  >
                    {c.certifications?.name}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* Availability & Booking Calendar */}
      <AvailabilityCalendar
        initialSlot={slot ? Number(slot) : undefined}
        proId={pro.id}
        availability={availability || []}
        busy={busy}
        busyLoadFailed={!!busyErr}
        serverNow={nowMs}
        availableNow={!!pro.available_now}
        eta={eta}
        isPlus={isPlus}
      />

      {/* Reviews */}
      {reviews && reviews.length > 0 && (
        <section className="bg-surface rounded-3xl p-6 border border-line space-y-4">
          <h2 className="font-serif text-xl font-semibold">Neighbor reviews</h2>
          <div className="divide-y divide-line">
            {reviews.map((r: any, i: number) => (
              <div key={i} className="py-3.5 first:pt-0 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold text-sm">{r.reviewer_name}</p>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold bg-surface-subtle px-2.5 py-1 rounded-full tabular-nums">
                    <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    {r.rating}/5
                  </span>
                </div>
                {r.comment && (
                  <p className="text-sm text-muted mt-1.5 leading-relaxed">
                    {r.comment}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}

      {user && user.id !== pro.id && (
        <SafetyActions userId={pro.id} userName={pro.full_name} />
      )}
    </div>
  )
}