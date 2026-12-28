'use server'

import { INSTANT_FEE_PERCENT } from '@/lib/policy'
import { createClient } from '@/lib/supabase/server'
import { hasPlus, instantFee, isHidden } from '@/lib/plans'
import { RECURRING_WEEKS } from '@/lib/policy'
import {
  Busy, HORIZON_DAYS, MAX_DURATION_MIN, MIN_DURATION_MIN, STEP_MIN,
  estimateArrival, getCoords, instantStartMs, openSlotsForDate, ymdInTz,
} from '@/lib/scheduling'

const INSTANT_STATUS = 'confirmed' // Book now is confirmed right away. Use 'pending' if Pros should accept first.

// Columns that may not exist in every version of your bookings table. If one is missing we skip it.
const OPTIONAL = ['service', 'estimated_total', 'is_instant', 'recurrence_group', 'end_time', 'recurring', 'is_recurring', 'family_notes', 'instant_book', 'platform_fee_percent', 'notes']

export type BookingResult =
  | { ok: true; proId: string; bookingId: string; extra?: { created: number; skipped: number } }
  | { ok: false; error: string; code?: 'auth' | 'taken' | 'eta_changed'; low?: number; high?: number }

type Input = {
  proId: string; durationMin: number; startMs?: number; instant?: boolean; expectedLow?: number
  notes?: string; familyNotes?: string; isRecurring?: boolean
  service?: string // one of the Pro's services; the estimate is worked out here, never taken from the browser
  address: string; accessNotes?: string
  clientLat?: number; clientLng?: number // the family's current location, only used to work out an arrival time
}

function coordsFrom(lat?: number, lng?: number) {
  const la = Number(lat), ln = Number(lng)
  return lat != null && lng != null && Number.isFinite(la) && Number.isFinite(ln) && Math.abs(la) <= 90 && Math.abs(ln) <= 180 ? { lat: la, lng: ln } : null
}

async function insertBooking(supabase: any, row: Record<string, any>) {
  const r = { ...row }
  for (let i = 0; i < 10; i++) {
    const { data, error } = await supabase.from('bookings').insert(r).select('id').single()
    if (!error) return { data }
    const m = /'([a-z_]+)' column/i.exec(error.message || '') || /column "?([a-z_]+)"?/i.exec(error.message || '')
    const col = m?.[1]
    if ((error.code === 'PGRST204' || error.code === '42703') && col && OPTIONAL.includes(col) && col in r) { delete r[col]; continue }
    return { error }
  }
  return { error: { message: 'insert failed', code: '' } }
}

async function loadBusy(supabase: any, proId: string, nowMs: number): Promise<{ busy: Busy[] } | { error: string }> {
  const from = new Date(nowMs - 86400000).toISOString()
  const to = new Date(nowMs + (HORIZON_DAYS + 2) * 86400000).toISOString()
  const rpc = await supabase.rpc('get_pro_busy_times', { p_pro_id: proId, p_from: from, p_to: to })
  let rows: any[] | null = null
  if (!rpc.error) rows = rpc.data
  else if (rpc.error.code === 'PGRST202' || rpc.error.code === '42883') {
    console.warn('get_pro_busy_times missing; run the database files')
    const fb = await supabase.from('bookings').select('start_time, end_time').eq('pro_id', proId).in('status', ['pending', 'confirmed'])
    rows = (fb.data || []).map((b: any) => ({ start_time: b.start_time, end_time: b.end_time || new Date(Date.parse(b.start_time) + 2 * 3600000).toISOString() }))
  } else { console.error('get_pro_busy_times failed', rpc.error); return { error: "We couldn't confirm availability just now. Please try again in a moment." } }
  return { busy: (rows || []).map((b: any) => ({ start: b.start_time, end: b.end_time })) }
}

/** Arrival range for "Book now". The Pro's location never leaves the server; only minutes are returned. */
export async function getArrivalEstimate(input: { proId: string; lat?: number; lng?: number }): Promise<
  { ok: true; status: 'ok' | 'unknown' | 'unavailable'; low?: number; high?: number; maxDuration?: number } | { ok: false }
> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false }
  const { data: pro } = await supabase.from('pro_public').select('*').eq('id', input.proId).eq('role', 'pro').single()
  if (!pro || isHidden(pro) || !pro.available_now) return { ok: true, status: 'unavailable' }
  const nowMs = Date.now()
  const b = await loadBusy(supabase, pro.id, nowMs)
  if ('error' in b) return { ok: true, status: 'unavailable' }
  const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  const eta = estimateArrival({ pro: getCoords(pro), client: coordsFrom(input.lat, input.lng) ?? getCoords(me), busy: b.busy, nowMs })
  return eta.status === 'unavailable' ? { ok: true, status: 'unavailable' } : { ok: true, status: eta.status, low: eta.low, high: eta.high, maxDuration: eta.maxDuration }
}

export async function createBooking(input: Input): Promise<BookingResult> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { ok: false, code: 'auth', error: 'Please log in to book.' }
  if (user.id === input.proId) return { ok: false, error: "You can't book yourself." }

  const dur = Number(input.durationMin)
  if (!Number.isInteger(dur) || dur < MIN_DURATION_MIN || dur > MAX_DURATION_MIN || dur % STEP_MIN !== 0) return { ok: false, error: 'Please choose a valid visit length.' }
  const address = String(input.address ?? '').trim().slice(0, 300)
  if (address.length < 8) return { ok: false, error: 'Please enter the address where the Pro should come (street and city).' }
  const accessNotes = String(input.accessNotes ?? '').trim().slice(0, 300)
  const notes = String(input.notes ?? '').slice(0, 300).trim()
  const familyNotes = String(input.familyNotes ?? '').slice(0, 300).trim()
  const nowMs = Date.now()

  const { data: pro } = await supabase.from('pro_public').select('*').eq('id', input.proId).eq('role', 'pro').single()
  if (!pro) return { ok: false, error: 'We could not find that Pro.' }
  if (isHidden(pro)) return { ok: false, error: 'This Pro is taking a break and is not accepting bookings right now.' }
  const { data: isBlocked } = await supabase.rpc('is_blocked_between', { p_other: pro.id })
  if (isBlocked === true) return { ok: false, error: 'You cannot book this Pro.' }

  const bz = await loadBusy(supabase, pro.id, nowMs)
  if ('error' in bz) return { ok: false, error: bz.error }
  const busy = bz.busy

  let startMs: number
  if (input.instant) {
    if (!pro.available_now) return { ok: false, error: 'This Pro is no longer available right now. Pick a time from the calendar.' }
    const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
    if (!hasPlus(me)) return { ok: false, error: 'Instant Book is a Plus feature. Pick a time from the calendar, or upgrade in Settings.' }
    const eta = estimateArrival({ pro: getCoords(pro), client: coordsFrom(input.clientLat, input.clientLng) ?? getCoords(me), busy, nowMs })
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

  // Which service, and a guide price from the Pro's own hourly rate. Families pay the Pro directly; this is an estimate only.
  const { data: svcRows } = await supabase.from('pro_services').select('service_name, rates').eq('pro_id', pro.id)
  const offered = (svcRows || []).filter((r: any) => r.service_name)
  let service: string | null = null
  if (offered.length) {
    service = offered.find((r: any) => r.service_name === input.service)?.service_name ?? (offered.length === 1 ? offered[0].service_name : null)
    if (!service) return { ok: false, error: 'Please choose which service you need.' }
  }
  const hourly = Number((offered.find((r: any) => r.service_name === service)?.rates || {})['Per hour'])
  const estimatedTotal = Number.isFinite(hourly) && hourly > 0 && hourly < 1000 ? Math.round(hourly * (dur / 60) * 100) / 100 : null

  const { data: payer } = await supabase.from('profiles').select('plan, trial_ends_at').eq('id', user.id).single()
  const feePercent = instantFee(hasPlus(payer)) || INSTANT_FEE_PERCENT
  const group = input.isRecurring && !input.instant ? crypto.randomUUID() : null
  const build = (ms: number, instant: boolean) => {
    const row: Record<string, any> = {
      client_id: user.id, pro_id: pro.id, status: instant ? INSTANT_STATUS : 'pending',
      start_time: new Date(ms).toISOString(), end_time: new Date(ms + dur * 60000).toISOString(),
      notes: notes || (instant ? 'Instant Book' : null), family_notes: familyNotes || null,
      recurring: !!input.isRecurring, is_recurring: !!input.isRecurring, recurrence_group: group,
      service, estimated_total: estimatedTotal,
    }
    if (instant) { row.instant_book = true; row.is_instant = true; row.platform_fee_percent = feePercent } // set here, never trusted from the browser
    return row
  }

  const first = await insertBooking(supabase, build(startMs, !!input.instant))
  if (first.error || !first.data) {
    if (first.error?.code === '23P01') return { ok: false, code: 'taken', error: 'Someone just booked that time. Please pick another.' }
    console.error('booking insert failed', first.error)
    return { ok: false, error: 'Something went wrong saving your booking. Please try again.' }
  }
  const ids: string[] = [String(first.data.id)]

  // Recurring: ask for the same time on the following weeks, only where the Pro is free.
  let skipped = 0
  if (group) {
    const { data: availability } = await supabase.from('availability').select('day_of_week, start_time, end_time').eq('pro_id', pro.id)
    const taken: Busy[] = [...busy, { start: new Date(startMs).toISOString(), end: new Date(startMs + dur * 60000).toISOString() }]
    for (let w = 1; w < RECURRING_WEEKS; w++) {
      const ms = startMs + w * 7 * 86400000
      const ok = openSlotsForDate(ymdInTz(ms), availability || [], taken, dur, nowMs).includes(ms)
      if (!ok) { skipped++; continue }
      const r = await insertBooking(supabase, build(ms, false))
      if (r.data) { ids.push(String(r.data.id)); taken.push({ start: new Date(ms).toISOString(), end: new Date(ms + dur * 60000).toISOString() }) } else skipped++
    }
  }

  // Address: stored privately; the Pro can only read it after they confirm.
  for (const id of ids) {
    const { error: aerr } = await supabase.rpc('set_booking_address', { p_booking: id, p_address: address, p_notes: accessNotes || null })
    if (aerr) console.error('set_booking_address failed (run matcha3e-v35.sql)', aerr.message)
  }

  const { error: msgErr } = await supabase.from('messages').insert({
    sender_id: user.id, receiver_id: pro.id, booking_id: ids[0],
    content: input.instant ? 'Instant booking confirmed!' : `New booking request${group ? ` (weekly, ${ids.length} weeks)` : ''}. Please confirm or decline.`,
  })
  if (msgErr) console.error('message insert failed', msgErr)
  await supabase.from('notifications').insert({
    user_id: pro.id, title: input.instant ? 'New Instant Booking' : 'New Booking Request',
    body: input.instant ? 'A client just booked you.' : 'A client sent you a booking request.', link: `/dashboard/bookings/${ids[0]}`,
  })
  return { ok: true, proId: pro.id, bookingId: ids[0], extra: group ? { created: ids.length, skipped } : undefined }
}

/** For the Pro, after confirming: the address, plus map coordinates (looked up once and saved). */
export async function getBookingRoute(bookingId: string): Promise<{ ok: true; address: string; accessNotes: string | null; lat: number | null; lng: number | null } | { ok: false }> {
  const supabase = await createClient()
  const { data } = await supabase.rpc('get_booking_address', { p_booking: String(bookingId) })
  const row = Array.isArray(data) ? data[0] : data
  if (!row?.address) return { ok: false }
  let lat: number | null = row.lat ?? null, lng: number | null = row.lng ?? null
  if (lat == null || lng == null) {
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 6000)
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(row.address)}`, {
        signal: ctrl.signal, headers: { 'User-Agent': 'MatchaHome/1.0 (support@matchahome.app)' }, cache: 'no-store',
      })
      clearTimeout(t)
      const j = await res.json()
      if (j?.[0]) {
        lat = Number(j[0].lat); lng = Number(j[0].lon)
        if (Number.isFinite(lat) && Number.isFinite(lng)) await supabase.rpc('set_booking_coords', { p_booking: String(bookingId), p_lat: lat, p_lng: lng })
        else { lat = null; lng = null }
      }
    } catch { /* the map is optional; the address and navigation links still work */ }
  }
  return { ok: true, address: row.address, accessNotes: row.access_notes ?? null, lat, lng }
}
