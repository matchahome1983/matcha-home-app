import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import AvailabilityCalendar from './availability-calendar'
import { Busy, HORIZON_DAYS, estimateArrival, getCoords } from '@/lib/scheduling'

export default async function ProProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: pro } = await supabase.from('profiles').select('*').eq('id', id).eq('role', 'pro').single()
  if (!pro) notFound()

  const { data: availability } = await supabase.from('availability').select('day_of_week, start_time, end_time').eq('pro_id', pro.id)
  const { data: certs } = await supabase.from('pro_certifications').select('certifications(name)').eq('pro_id', pro.id)
  const certNames = certs?.map((c: any) => c.certifications.name) || []

  // Booked times only (no names or notes) so the calendar can hide taken slots.
  const nowMs = Date.now()
  const { data: busyRows, error: busyErr } = await supabase.rpc('get_pro_busy_times', {
    p_pro_id: pro.id,
    p_from: new Date(nowMs - 86400000).toISOString(),
    p_to: new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString(),
  })
  if (busyErr) console.error('get_pro_busy_times failed', busyErr)
  const busy: Busy[] = (busyRows || []).map((b: any) => ({ start: b.start_time, end: b.end_time }))

  // Arrival estimate is worked out here so exact locations never reach the browser.
  let eta = null
  if (pro.available_now) {
    const { data: { user } } = await supabase.auth.getUser()
    let me = null
    if (user) {
      const res = await supabase.from('profiles').select('*').eq('id', user.id).single()
      me = res.data
    }
    eta = estimateArrival({ pro: getCoords(pro), client: getCoords(me), busy, nowMs })
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <AvailabilityCalendar
        proId={pro.id}
        availability={availability || []}
        busy={busy}
        busyLoadFailed={!!busyErr}
        serverNow={nowMs}
        availableNow={!!pro.available_now}
        eta={eta}
        fullName={pro.full_name}
        bio={pro.bio}
        hourlyRate={pro.hourly_rate}
        certs={certNames}
      />
    </div>
  )
}
