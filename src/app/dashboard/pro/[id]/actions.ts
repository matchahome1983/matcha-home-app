'use server'

import { createClient } from '@/lib/supabase/server'
import { hasPlus, isHidden } from '@/lib/plans'
import {
  Busy, HORIZON_DAYS, MAX_DURATION_MIN, MIN_DURATION_MIN, STEP_MIN,
  estimateArrival, getCoords, instantStartMs, openSlotsForDate, ymdInTz,
} from '@/lib/scheduling'

const INSTANT_STATUS = 'confirmed' // Book now is confirmed right away. Use 'pending' if Pros should accept first.
const INSTANT_FEE_PERCENT = 10
// Columns that may not exist in every version of your bookings table. If one is missing we skip it.
const OPTIONAL = ['end_time', 'recurring', 'is_recurring', 'family_notes', 'instant_book', 'platform_fee_percent', 'notes']

export type BookingResult =
  | { ok: true; proId: string }
  | { ok: false; error: string; code?: 'auth' | 'taken' | 'eta_changed'; low?: number; high?: number }

type Input = {
  proId: string
  durationMin: number
  startMs?: number
  instant?: boolean
  expectedLow?: number
  notes?: string
  familyNotes?: string
  isRecurring?: boolean
}

async function insertBooking(supabase: any, row: Record<string, any>) {
  const r = { ...row }
  for (let i = 0; i < 8; i++) {
    const { data, error } = await supabase.from('bookings').insert(r).select('id').single()
    if (!error) return { data }
    const m = /'([a-z_]+)' column/i.exec(error.message || '') || /column "?([a-z_]+)"?/i.exec(error.message || '')
    const col = m?.[1]
    if ((error.code === 'PGRST204' || error.code === '42703') && col && OPTIONAL.includes(col) && col in r) { delete r[col]; continue }
    return { error }
  }
  return { error: { message: 'insert failed', code: '' } }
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
  const notes = String(input.notes ?? '').slice(0, 300).trim()
  const familyNotes = String(input.familyNotes ?? '').slice(0, 300).trim()
  const nowMs = Date.now()

  const { data: pro } = await supabase.from('profiles').select('*').eq('id', input.proId).eq('role', 'pro').single()
  if (!pro) return { ok: false, error: 'We could not find that Pro.' }
  if (isHidden(pro)) return { ok: false, error: 'This Pro is taking a break and is not accepting bookings right now.' }

  const { data: isBlocked } = await supabase.rpc('is_blocked_between', { p_other: pro.id })
  if (isBlocked === true) return { ok: false, error: 'You cannot book this Pro.' }

  // Booked times, from a database function that returns times only (no names or notes).
  const from = new Date(nowMs - 86400000).toISOString()
  const to = new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString()
  let rows: any[] | null = null
  const rpc = await supabase.rpc('get_pro_busy_times', { p_pro_id: pro.id, p_from: from, p_to: to })
  if (!rpc.error) rows = rpc.data
  else if (rpc.error.code === 'PGRST202' || rpc.error.code === '42883') {
    // Function not installed yet (matcha3-foundation.sql). Fall back to what this account can see.
    console.warn('get_pro_busy_times missing; run matcha3-foundation.sql')
    const fb = await supabase.from('bookings').select('start_time, end_time').eq('pro_id', pro.id).in('status', ['pending', 'confirmed'])
    rows = (fb.data || []).map((b: any) => ({ start_time: b.start_time, end_time: b.end_time || new Date(Date.parse(b.start_time) + 2 * 3600000).toISOString() }))
  } else {
    console.error('get_pro_busy_times failed', rpc.error)
    return { ok: false, error: "We couldn't confirm availability just now. Please try again in a moment." }
  }
  const busy: Busy[] = (rows || []).map((b: any) => ({ start: b.start_time, end: b.end_time }))

  let startMs: number
  if (input.instant) {
    if (!pro.available_now) return { ok: false, error: 'This Pro is no longer available right now. Pick a time from the calendar.' }
    const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    if (!hasPlus(me)) return { ok: false, error: 'Instant Book is a Plus feature. Pick a time from the calendar, or upgrade in Settings.' }
    const eta = estimateArrival({ pro: getCoords(pro), client: getCoords(me), busy, nowMs })
    if (eta.status === 'unavailable') return { ok: false, error: 'This Pro cannot arrive soon enough right now. Pick a time from the calendar.' }
    if (input.expectedLow != null && Math.abs(eta.low - Number(input.expectedLow)) > 10) {
      return { ok: false, code: 'eta_changed', low: eta.low, high: eta.high, error: `The arrival estimate changed to about ${eta.low}–${eta.high} min. Tap Book now again to confirm.` }
    }
    if (dur > eta.maxDuration) return { ok: false, error: `This Pro can fit up to ${eta.maxDuration / 60} hours right now. Choose a shorter visit.` }
    startMs = instantStartMs(nowMs, eta.low)
  } else {
    startMs = Number(input.startMs)
    if (!Number.isFinite(startMs)) return { ok: false, error: 'Please pick a time.' }
    const { data: availability } = await supabase.from('availability').select('day_of_week, start_time, end_time').eq('pro_id', pro.id)
    if (!openSlotsForDate(ymdInTz(startMs), availability || [], busy, dur, nowMs).includes(startMs)) {
      return { ok: false, code: 'taken', error: 'That time is no longer available. Please pick another.' }
    }
  }

  const row: Record<string, any> = {
    client_id: user.id,
    pro_id: pro.id,
    status: input.instant ? INSTANT_STATUS : 'pending',
    start_time: new Date(startMs).toISOString(),
    end_time: new Date(startMs + dur * 60000).toISOString(),
    notes: notes || (input.instant ? 'Instant Book' : null),
    family_notes: familyNotes || null,
    recurring: !!input.isRecurring,
    is_recurring: !!input.isRecurring,
  }
  if (input.instant) { row.instant_book = true; row.platform_fee_percent = INSTANT_FEE_PERCENT } // set here, never trusted from the browser

  const { data, error } = await insertBooking(supabase, row)
  if (error || !data) {
    if (error?.code === '23P01') return { ok: false, code: 'taken', error: 'Someone just booked that time. Please pick another.' }
    console.error('booking insert failed', error)
    return { ok: false, error: 'Something went wrong saving your booking. Please try again.' }
  }

  // Same follow-ups your calendar did before: a message to the Pro, and a notification.
  const { error: msgErr } = await supabase.from('messages').insert({
    sender_id: user.id, receiver_id: pro.id, booking_id: data.id,
    content: input.instant ? 'Instant booking confirmed!' : `New booking request${input.isRecurring ? ' (recurring)' : ''}. Please confirm or decline.`,
  })
  if (msgErr) console.error('message insert failed', msgErr)
  const { error: noteErr } = await supabase.from('notifications').insert({
    user_id: pro.id,
    title: input.instant ? 'New Instant Booking' : 'New Booking Request',
    body: input.instant ? 'A client just booked you.' : 'A client sent you a booking request.',
    link: `/dashboard/bookings/${data.id}`,
  })
  if (noteErr) console.error('notification insert failed', noteErr)

  return { ok: true, proId: pro.id }
}
