import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import AddToCircleButton from './add-to-circle-button'
import AvailabilityCalendar from './availability-calendar'
import { isHidden } from '@/lib/plans'
import SafetyActions from '@/components/safety-actions'
import { Busy, HORIZON_DAYS, estimateArrival, getCoords } from '@/lib/scheduling'

export default async function ProProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()

  const { data: pro } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .eq('role', 'pro')
    .single()

  if (!pro) notFound()
  if (isHidden(pro)) {
    return (
      <div className="max-w-3xl mx-auto py-16 text-center">
        <h1 className="text-2xl font-semibold">{pro.full_name} is taking a break</h1>
        <p className="text-gray-600 mt-2">They are not accepting bookings right now. Check back soon.</p>
        <Link href="/dashboard/search" className="inline-block mt-4 text-sm text-[#5c7d4e] hover:underline">Find other Pros</Link>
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
  const { data: avgRating } = await supabase.rpc('get_average_rating', { pro_id: pro.id })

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
      (!!clientProfile?.trial_ends_at && new Date(clientProfile.trial_ends_at) > new Date())
  }

  const { data: neighborCount } = user ? await supabase.rpc('pro_neighbor_stats', { p_pro: pro.id }) : { data: 0 }

  // Booked times only (no names or notes), so the calendar can hide taken slots.
  const nowMs = Date.now()
  const { data: busyRows, error: busyErr } = await supabase.rpc('get_pro_busy_times', {
    p_pro_id: pro.id,
    p_from: new Date(nowMs - 86400000).toISOString(),
    p_to: new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString(),
  })
  if (busyErr) console.error('get_pro_busy_times failed (run matcha3-foundation.sql):', busyErr.message)
  const busy: Busy[] = (busyRows || []).map((b: any) => ({ start: b.start_time, end: b.end_time }))
  // Arrival estimate is worked out here so exact locations never reach the browser.
  const eta = pro.available_now ? estimateArrival({ pro: getCoords(pro), client: getCoords(me), busy, nowMs }) : null

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3] mb-6">
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 rounded-full bg-[#f0f7ed] flex items-center justify-center text-2xl font-medium text-[#5c7d4e] overflow-hidden">
            {pro.avatar_url ? (
              <Image src={pro.avatar_url} alt={pro.full_name || 'Pro'} width={80} height={80} className="object-cover" />
            ) : (
              (pro.full_name || 'P')[0]
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl font-semibold">{pro.full_name}</h1>
            <p className="text-gray-600">{pro.city}</p>
            <p className="text-lg font-medium text-[#5c7d4e] mt-1">${pro.hourly_rate}/hr</p>
            {avgRating && (
              <p className="text-sm text-yellow-600 mt-1">★ {Number(avgRating).toFixed(1)}</p>
            )}
          </div>
        </div>

        {pro.bio && <p className="mt-4 text-gray-700 leading-relaxed">{pro.bio}</p>}

        <div className="flex flex-wrap gap-3 mt-5">
          <AddToCircleButton proId={pro.id} />
          <Link
            href={`/dashboard/messages?with=${pro.id}`}
            className="border border-[#5c7d4e] text-[#5c7d4e] px-4 py-2 rounded-xl text-sm font-medium"
          >
            Message
          </Link>
        </div>
      </div>

      {services && services.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
          <h2 className="font-semibold mb-3">Services</h2>
          <div className="flex flex-wrap gap-2">
            {services.map((s: any) => (
              <span key={s.services?.name || s.id} className="bg-[#f0f7ed] text-[#5c7d4e] text-sm px-3 py-1 rounded-full">
                {s.services?.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {certs && certs.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
          <h2 className="font-semibold mb-3">Certifications</h2>
          <div className="flex flex-wrap gap-2">
            {certs.map((c: any) => (
              <span key={c.certifications?.name || c.id} className="bg-blue-50 text-blue-800 text-sm px-3 py-1 rounded-full">
                {c.certifications?.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {Number(neighborCount) > 0 && (
        <p className="mb-4 inline-block text-sm bg-[#f0f7ed] text-[#5c7d4e] px-3 py-1.5 rounded-full font-medium">
          Recommended by {neighborCount} neighbor{Number(neighborCount) > 1 ? 's' : ''} in your circles
        </p>
      )}
      <AvailabilityCalendar
        proId={pro.id}
        availability={availability || []}
        busy={busy}
        busyLoadFailed={!!busyErr}
        serverNow={nowMs}
        availableNow={!!pro.available_now}
        eta={eta}
        isPlus={isPlus}
      />

      {reviews && reviews.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mt-6">
          <h2 className="font-semibold mb-4">Reviews</h2>
          {reviews.map((r: any, i: number) => (
            <div key={i} className="border-b last:border-0 py-3">
              <p className="font-medium">{r.rating}/5 — {r.reviewer_name}</p>
              {r.comment && <p className="text-sm text-gray-600 mt-1">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
      {user && user.id !== pro.id && <SafetyActions userId={pro.id} userName={pro.full_name} />}
    </div>
  )
}