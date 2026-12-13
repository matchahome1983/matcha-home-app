// src/lib/scheduling.ts
// Shared by the server (page.tsx, actions.ts) and the browser (calendar).
// Pure functions only: no database or React in here.

// ---- Settings you can tune in one place ---------------------------------
export const TZ = 'America/Los_Angeles' // Pros' local time zone (Granite Bay)
export const BUFFER_MIN = 15            // gap kept before/after every job
export const STEP_MIN = 30              // start times offered every 30 min
export const MIN_NOTICE_MIN = 60        // scheduled bookings need 1 hr notice
export const HORIZON_DAYS = 60          // how far ahead families can book
export const MAX_NOW_ETA_MIN = 90       // hide "Book now" if arrival is later
export const MIN_DURATION_MIN = 60
export const MAX_DURATION_MIN = 480
const DRIVE_MIN_PER_MILE = 2.5          // straight-line miles -> drive minutes
const DEFAULT_DRIVE_MIN = 20            // used when a location is missing

// ---- Types ---------------------------------------------------------------
export type AvailabilitySlot = { day_of_week: string; start_time: string; end_time: string }
export type Busy = { start: string; end: string }
export type Coords = { lat: number; lng: number }
export type Eta =
  | { status: 'ok' | 'unknown'; low: number; high: number; maxDuration: number }
  | { status: 'unavailable' }

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const pad = (n: number) => String(n).padStart(2, '0')

// ---- Time zone helpers (no libraries needed) -----------------------------
function partsInTz(ms: number, tz: string) {
  const f = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
  const p: Record<string, string> = {}
  for (const x of f.formatToParts(new Date(ms))) p[x.type] = x.value
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute, s: +p.second }
}

function offsetMs(ms: number, tz: string) {
  const p = partsInTz(ms, tz)
  return Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi, p.s) - Math.floor(ms / 1000) * 1000
}

/** 'YYYY-MM-DD' for an instant, in the Pro's time zone. */
export function ymdInTz(ms: number, tz = TZ) {
  const p = partsInTz(ms, tz)
  return `${p.y}-${pad(p.mo)}-${pad(p.d)}`
}

/** The instant (ms) for a wall-clock time like 2026-12-05 at 540 min (9:00 AM) in the Pro's zone. */
export function zonedToMs(ymd: string, minutes: number, tz = TZ) {
  const [y, m, d] = ymd.split('-').map(Number)
  const guess = Date.UTC(y, m - 1, d, 0, minutes)
  let ms = guess - offsetMs(guess, tz)
  ms = guess - offsetMs(ms, tz) // second pass handles daylight-saving edges
  return ms
}

export function addDays(ymd: string, n: number) {
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d) + n * 86400000).toISOString().slice(0, 10)
}

export function weekdayName(ymd: string) {
  const [y, m, d] = ymd.split('-').map(Number)
  return DAY_NAMES[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]
}

export function parseHM(t: string) {
  const [h, m] = (t || '0:0').split(':').map(Number)
  return h * 60 + (m || 0)
}

// ---- Formatting ----------------------------------------------------------
export function formatMinutes(mins: number) {
  const h = Math.floor(mins / 60) % 24
  const m = mins % 60
  return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'PM' : 'AM'}`
}

export function formatTimeMs(ms: number) {
  const p = partsInTz(ms, TZ)
  return formatMinutes(p.h * 60 + p.mi)
}

export function hourOfMs(ms: number) {
  return partsInTz(ms, TZ).h
}

export function dayLabel(ymd: string, todayYmd: string) {
  if (ymd === todayYmd) return 'Today'
  if (ymd === addDays(todayYmd, 1)) return 'Tomorrow'
  const [y, m, d] = ymd.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  })
}

export function durationLabel(mins: number) {
  const h = mins / 60
  return Number.isInteger(h) ? `${h} ${h === 1 ? 'hr' : 'hrs'}` : `${h.toFixed(1)} hrs`
}

// ---- Availability --------------------------------------------------------
/** True if [startMs, endMs] runs into an existing booking (including the buffer). */
export function conflicts(startMs: number, endMs: number, busy: Busy[]) {
  const buf = BUFFER_MIN * 60000
  return busy.some(b => {
    const bs = Date.parse(b.start), be = Date.parse(b.end)
    return startMs < be + buf && endMs + buf > bs
  })
}

/**
 * Every start time (as an instant in ms) a family can book on one day for a
 * visit of `durationMin`. Removes booked times, the buffer, and anything
 * inside the minimum-notice window.
 */
export function openSlotsForDate(
  ymd: string,
  availability: AvailabilitySlot[],
  busy: Busy[],
  durationMin: number,
  nowMs: number,
) {
  const dayName = weekdayName(ymd)
  const out = new Set<number>()
  for (const w of availability) {
    if (w.day_of_week !== dayName) continue
    const ws = parseHM(w.start_time), we = parseHM(w.end_time)
    for (let t = ws; t + durationMin <= we; t += STEP_MIN) {
      const startMs = zonedToMs(ymd, t)
      const endMs = startMs + durationMin * 60000
      if (startMs < nowMs + MIN_NOTICE_MIN * 60000) continue
      if (conflicts(startMs, endMs, busy)) continue
      out.add(startMs)
    }
  }
  return [...out].sort((a, b) => a - b)
}

// ---- "Book now" arrival estimate -----------------------------------------
export function getCoords(p: any): Coords | null {
  if (!p) return null
  const rawLat = p.lat ?? p.latitude ?? p.approx_lat
  const rawLng = p.lng ?? p.lon ?? p.longitude ?? p.approx_lng
  if (rawLat == null || rawLng == null) return null
  const lat = Number(rawLat), lng = Number(rawLng)
  return Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 ? { lat, lng } : null
}

function miles(a: Coords, b: Coords) {
  const R = 3958.8
  const dLat = ((b.lat - a.lat) * Math.PI) / 180
  const dLon = ((b.lng - a.lng) * Math.PI) / 180
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))
}

const roundUp5 = (n: number) => Math.ceil(n / 5) * 5

/**
 * arrival = (time until the current job ends) + drive time + 15 min buffer,
 * shown as a 10-minute range. Also works out the longest visit that fits
 * before the Pro's next booking.
 */
export function estimateArrival(args: {
  pro: Coords | null
  client: Coords | null
  busy: Busy[]
  nowMs: number
}): Eta {
  const { pro, client, busy, nowMs } = args
  const current = busy.find(b => Date.parse(b.start) <= nowMs && Date.parse(b.end) > nowMs)
  const waitMin = current ? Math.ceil((Date.parse(current.end) - nowMs) / 60000) : 0
  const known = !!(pro && client)
  const drive = known ? Math.max(5, Math.round(miles(pro!, client!) * DRIVE_MIN_PER_MILE)) : DEFAULT_DRIVE_MIN

  const low = roundUp5(waitMin + drive + BUFFER_MIN)
  if (low > MAX_NOW_ETA_MIN) return { status: 'unavailable' }

  const arrivalMs = instantStartMs(nowMs, low)
  for (let dur = MAX_DURATION_MIN; dur >= MIN_DURATION_MIN; dur -= STEP_MIN) {
    if (!conflicts(arrivalMs, arrivalMs + dur * 60000, busy)) {
      return { status: known ? 'ok' : 'unknown', low, high: low + 10, maxDuration: dur }
    }
  }
  return { status: 'unavailable' }
}

/** Start time stored for a Book now booking: arrival, rounded up to 5 minutes. */
export function instantStartMs(nowMs: number, lowMin: number) {
  return Math.ceil((nowMs + lowMin * 60000) / 300000) * 300000
}

/** The soonest opening in the next `days` days (used for "Next opening" on search and Circle cards). */
export function nextOpening(av: AvailabilitySlot[], busy: Busy[], nowMs: number, durationMin = 120, days = 14) {
  const today = ymdInTz(nowMs)
  for (let i = 0; i <= days; i++) {
    const ymd = addDays(today, i)
    const s = openSlotsForDate(ymd, av, busy, durationMin, nowMs)
    if (s.length) return { ymd, ms: s[0] }
  }
  return null
}

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SHORT: Record<string, string> = { Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun' }

/** Hours for each weekday that has any, for example { Monday: "9:00 AM–12:00 PM, 5:00 PM–9:00 PM" }. */
export function hoursByDay(av: AvailabilitySlot[]) {
  const out: [string, string][] = []
  for (const d of WEEK) {
    const w = av.filter(a => a.day_of_week === d).sort((a, b) => parseHM(a.start_time) - parseHM(b.start_time))
    if (w.length) out.push([d, w.map(x => `${formatMinutes(parseHM(x.start_time))}–${formatMinutes(parseHM(x.end_time))}`).join(', ')])
  }
  return out
}

/** One short line, such as "Mon–Fri 9:00 AM–5:00 PM · Sat 10:00 AM–2:00 PM". */
export function summarizeAvailability(av: AvailabilitySlot[]) {
  const rows = hoursByDay(av)
  if (!rows.length) return 'No set hours yet'
  const runs: { from: string; to: string; text: string }[] = []
  for (const [d, text] of rows) {
    const last = runs[runs.length - 1]
    if (last && last.text === text && WEEK.indexOf(d) === WEEK.indexOf(last.to) + 1) last.to = d
    else runs.push({ from: d, to: d, text })
  }
  return runs.map(r => `${r.from === r.to ? SHORT[r.from] : `${SHORT[r.from]}–${SHORT[r.to]}`} ${r.text}`).join(' · ')
}

/** Up to `max` start times for one day, spread across EACH set of hours (not just the first one). */
export function pickSlotsPerWindow(slots: number[], max = 4) {
  if (!slots.length) return []
  const clusters: number[][] = [[slots[0]]]
  for (let i = 1; i < slots.length; i++) {
    if (slots[i] - slots[i - 1] > STEP_MIN * 60000) clusters.push([slots[i]])
    else clusters[clusters.length - 1].push(slots[i])
  }
  const picks = clusters.map(c => c[0])
  for (let k = 2; picks.length < max; k += 2) {
    let added = false
    for (const c of clusters) { if (c[k] != null && picks.length < max) { picks.push(c[k]); added = true } }
    if (!added) break
  }
  return picks.sort((a, b) => a - b).slice(0, Math.max(max, clusters.length))
}
