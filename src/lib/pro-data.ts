import { isHidden } from '@/lib/plans'
import {
  Busy, addDays, nextOpening, openSlotsForDate, pickSlotsPerWindow, summarizeAvailability, ymdInTz, zonedToMs,
} from '@/lib/scheduling'

export type ProCardData = {
  id: string; name: string; city: string; rate: number | null; avatar: string | null; availableNow: boolean
  services: string[]; avail: { day_of_week: string; start_time: string; end_time: string }[]; busy: Busy[]
  slots: number[]; hours: string; next: { ymd: string; ms: number } | null
  rating: { avg: number; count: number } | null; booked: number; inCircle: boolean; badges: string[]
  years: number | null; families: number | null; prefs: string[]
  visits: number; repeatFamilies: number; top: boolean; reply: number | null
}

const one = (x: any) => (Array.isArray(x) ? x[0] : x)
const BADGES: Record<string, string> = { id: 'ID verified', background: 'Background checked', livescan: 'LiveScan', cpr: 'CPR certified', references: 'References checked' }

async function loadServices(supabase: any, ids: string[]) {
  // Works whether your table stores the name directly (service_name) or links to a services table.
  for (const sel of ['pro_id, service_name, services(name)', 'pro_id, services(name)', 'pro_id, service_name']) {
    const { data, error } = await supabase.from('pro_services').select(sel).in('pro_id', ids)
    if (!error) return data || []
  }
  return []
}

/** Loads Pros with real data: services, bookable times, rating, how often booked, Circle state and verification badges. */
export async function loadProCards(supabase: any, opts: { availableNow?: boolean; ids?: string[]; limit?: number } = {}): Promise<ProCardData[]> {
  const { data: { user } } = await supabase.auth.getUser()
  let q = supabase.from('pro_public').select('*').eq('role', 'pro')
  if (opts.availableNow) q = q.eq('available_now', true)
  if (opts.ids) { if (!opts.ids.length) return []; q = q.in('id', opts.ids) }
  const { data: prof } = await q
  const { data: bl } = user ? await supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id) : { data: [] as any[] }
  const blocked = new Set((bl || []).map((r: any) => r.blocked_id))
  let list = (prof || []).filter((p: any) => !isHidden(p) && !blocked.has(p.id) && p.id !== user?.id)
  if (opts.limit) list = list.slice(0, opts.limit)
  const ids = list.map((p: any) => p.id)
  if (!ids.length) return []

  const nowMs = Date.now()
  const safe = async (f: () => PromiseLike<any>) => { try { const r = await f(); return r?.error ? [] : r?.data || [] } catch { return [] } }
  const [ps, av, busyRows, rat, cnt, ver, cm, trust, topRows, replyRows] = await Promise.all([
    loadServices(supabase, ids),
    safe(() => supabase.from('availability').select('pro_id, day_of_week, start_time, end_time').in('pro_id', ids)),
    safe(() => supabase.rpc('get_busy_times_for_pros', { p_pro_ids: ids, p_from: new Date(nowMs - 86400000).toISOString(), p_to: new Date(nowMs + 16 * 86400000).toISOString() })),
    safe(() => supabase.rpc('pro_rating_stats', { p_pro_ids: ids })),
    safe(() => supabase.rpc('pro_booking_counts', { p_pro_ids: ids })),
    safe(() => supabase.rpc('pro_verifications', { p_pro_ids: ids })),
    user ? safe(() => supabase.from('circle_members').select('pro_id').eq('client_id', user.id)) : Promise.resolve([]),
    safe(() => supabase.rpc('pro_trust_stats', { p_pro_ids: ids })),
    safe(() => supabase.rpc('top_pros', { p_ids: ids })),
    safe(() => supabase.rpc('pro_response_stats', { p_ids: ids })),
  ])
  const replyMap: Record<string, number> = {}
  for (const r of replyRows as any[]) replyMap[r.pro_id] = r.median_minutes
  const topSet = new Set<string>(topRows.map((r: any) => r.pro_id))
  const tm = Object.fromEntries(trust.map((r: any) => [r.pro_id, r]))
  const group = (rows: any[], f: (r: any) => any) => { const m: Record<string, any[]> = {}; rows.forEach(r => { const v = f(r); if (v != null) (m[r.pro_id] ||= []).push(v) }); return m }
  const svc = group(ps, r => r.service_name || one(r.services)?.name)
  const avail = group(av, r => r)
  const busy = group(busyRows, r => ({ start: r.start_time, end: r.end_time }) as Busy)
  const badges = group(ver, r => BADGES[r.kind])
  const rm = Object.fromEntries(rat.map((r: any) => [r.pro_id, r]))
  const cc = Object.fromEntries(cnt.map((r: any) => [r.pro_id, r.n]))
  const circ = new Set(cm.map((r: any) => r.pro_id))
  const today = ymdInTz(nowMs)

  return list.map((p: any): ProCardData => {
    const a = avail[p.id] || [], b = busy[p.id] || []
    let slots: number[] = []
    for (let i = 0; i <= 7 && !slots.length; i++) slots = pickSlotsPerWindow(openSlotsForDate(addDays(today, i), a, b, 120, nowMs), 4)
    return {
      id: p.id, name: p.full_name || 'Pro', city: p.city || '', rate: p.hourly_rate ?? null, avatar: p.avatar_url || null,
      availableNow: !!p.available_now, services: [...new Set<string>(svc[p.id] || [])], avail: a, busy: b, slots,
      hours: summarizeAvailability(a), next: nextOpening(a, b, nowMs),
      rating: rm[p.id] && rm[p.id].n > 0 ? { avg: Number(rm[p.id].avg_rating), count: rm[p.id].n } : null,
      booked: cc[p.id] || 0, inCircle: circ.has(p.id), badges: [...new Set<string>(badges[p.id] || [])],
      top: topSet.has(p.id), reply: replyMap[p.id] ?? null, visits: tm[p.id]?.completed_visits || 0, repeatFamilies: tm[p.id]?.repeat_families || 0,
      years: p.years_experience ?? null, families: p.families_helped ?? null, prefs: Array.isArray(p.preferences) ? p.preferences : [],
    }
  })
}

/** Open start times on a chosen day, closest to the time the family asked for. */
export function slotsNear(c: ProCardData, ymd: string, durationMin: number, aroundMin: number, max = 4) {
  const open = openSlotsForDate(ymd, c.avail, c.busy, durationMin, Date.now())
  if (!open.length) return []
  const target = zonedToMs(ymd, aroundMin)
  return [...open].sort((x, y) => Math.abs(x - target) - Math.abs(y - target)).slice(0, max).sort((x, y) => x - y)
}

/** "Replies in about 10 min" style text, or null when we do not have enough data yet. */
export function replyText(mins: number | null | undefined): string | null {
  if (mins == null) return null
  if (mins <= 5) return 'Replies within minutes'
  if (mins < 60) return `Replies in about ${Math.round(mins / 5) * 5} min`
  if (mins < 1440) return `Replies in about ${Math.round(mins / 60)} hr`
  return 'Replies within a day or two'
}
