'use server'

import { createClient } from '@/lib/supabase/server'
import {
  Busy,
  HORIZON_DAYS,
  MAX_DURATION_MIN,
  MIN_DURATION_MIN,
  STEP_MIN,
  estimateArrival,
  getCoords,
  instantStartMs,
  openSlotsForDate,
  ymdInTz,
} from '@/lib/scheduling'

// Book now bookings are confirmed right away (matches the wording on the form).
// Change to 'pending' if you want Pros to accept Book now requests first.
const INSTANT_STATUS = 'confirmed'
const INSTANT_FEE_PERCENT = 10

export type BookingResult =
  | { ok: true }
  | { ok: false; error: string; code?: 'auth' | 'taken' | 'eta_changed'; low?: number; high?: number }

type Input = {
  proId: string
  durationMin: number
  startMs?: number        // scheduled bookings: the slot the family picked
  instant?: boolean       // Book now
  expectedLow?: number    // arrival estimate the family saw (Book now)
  notes?: string
  isRecurring?: boolean
}

export async function createBooking(input: Input): Promise<BookingResult> {
  const supabase = await createClient()

  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, code: 'auth', error: 'Please log in to book.' }
  if (user.id === input.proId) return { ok: false, error: "You can't book yourself." }

  const dur = Number(input.durationMin)
  if (!Number.isInteger(dur) || dur < MIN_DURATION_MIN || dur > MAX_DURATION_MIN || dur % STEP_MIN !== 0) {
    return { ok: false, error: 'Please choose a valid visit length.' }
  }
  const notes = String(input.notes ?? '').slice(0, 1000)
  const nowMs = Date.now()

  const { data: pro } = await supabase
    .from('profiles').select('*').eq('id', input.proId).eq('role', 'pro').single()
  if (!pro) return { ok: false, error: 'We could not find that Pro.' }

  // Busy times come from a database function that returns times only (no names or notes).
  const { data: busyRows, error: busyErr } = await supabase.rpc('get_pro_busy_times', {
    p_pro_id: pro.id,
    p_from: new Date(nowMs - 86400000).toISOString(),
    p_to: new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString(),
  })
  if (busyErr) {
    // Fail closed: never book if we can't confirm the Pro is free.
    console.error('get_pro_busy_times failed', busyErr)
    return { ok: false, error: "We couldn't confirm availability just now. Please try again in a moment." }
  }
  const busy: Busy[] = (busyRows || []).map((b: any) => ({ start: b.start_time, end: b.end_time }))

  let startMs: number
  if (input.instant) {
    if (!pro.available_now) {
      return { ok: false, error: 'This Pro is no longer available right now. Pick a time from the calendar.' }
    }
    const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    const eta = estimateArrival({ pro: getCoords(pro), client: getCoords(me), busy, nowMs })
    if (eta.status === 'unavailable') {
      return { ok: false, error: 'This Pro cannot arrive soon enough right now. Pick a time from the calendar.' }
    }
    if (input.expectedLow != null && Math.abs(eta.low - Number(input.expectedLow)) > 10) {
      return {
        ok: false, code: 'eta_changed', low: eta.low, high: eta.high,
        error: `The arrival estimate changed to about ${eta.low}–${eta.high} min. Tap Book now again to confirm.`,
      }
    }
    if (dur > eta.maxDuration) {
      return { ok: false, error: `This Pro can fit up to ${eta.maxDuration / 60} hours right now. Choose a shorter visit.` }
    }
    startMs = instantStartMs(nowMs, eta.low)
  } else {
    startMs = Number(input.startMs)
    if (!Number.isFinite(startMs)) return { ok: false, error: 'Please pick a time.' }
    const { data: availability } = await supabase
      .from('availability').select('day_of_week, start_time, end_time').eq('pro_id', pro.id)
    const open = openSlotsForDate(ymdInTz(startMs), availability || [], busy, dur, nowMs)
    if (!open.includes(startMs)) {
      return { ok: false, code: 'taken', error: 'That time is no longer available. Please pick another.' }
    }
  }

  const endMs = startMs + dur * 60000
  const row: Record<string, any> = {
    client_id: user.id,
    pro_id: pro.id,
    start_time: new Date(startMs).toISOString(),
    end_time: new Date(endMs).toISOString(),
    notes: input.instant ? notes || 'Instant Book' : notes,
    is_recurring: !!input.isRecurring,
    status: input.instant ? INSTANT_STATUS : 'pending',
  }
  if (input.instant) {
    row.instant_book = true
    row.platform_fee_percent = INSTANT_FEE_PERCENT // set here, never trusted from the browser
  }

  const { error } = await supabase.from('bookings').insert(row)
  if (error) {
    // 23P01 = the database's no-double-booking rule caught a race (see scheduling.sql)
    if (error.code === '23P01') {
      return { ok: false, code: 'taken', error: 'Someone just booked that time. Please pick another.' }
    }
    console.error('booking insert failed', error)
    return { ok: false, error: 'Something went wrong saving your booking. Please try again.' }
  }

  const { error: noteErr } = await supabase.from('notifications').insert({
    user_id: pro.id,
    title: input.instant ? 'New Instant Booking' : 'New Booking Request',
    body: input.instant
      ? `A client just booked you for ${dur / 60} hours, arriving in about ${Math.round((startMs - nowMs) / 60000)} minutes.`
      : 'A client sent you a booking request.',
    link: '/dashboard/requests',
  })
  if (noteErr) console.error('notification insert failed', noteErr)

  return { ok: true }
}
