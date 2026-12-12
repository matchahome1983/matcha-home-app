import { isHidden } from '@/lib/plans'
import { Busy, nextOpening, openSlotsForDate, addDays, ymdInTz } from '@/lib/scheduling'

export type ProCardData = {
  id: string; name: string; city: string; rate: number | null; avatar: string | null; availableNow: boolean
  services: string[]; avail: { day_of_week: string; start_time: string; end_time: string }[]
  slots: number[]; next: { ymd: string; ms: number } | null
  rating: { avg: number; count: number } | null; booked: number; inCircle: boolean
}

const one = (x: any) => (Array.isArray(x) ? x[0] : x)

/** Loads Pros with everything a result card needs: services, next open times, rating, how often booked, Circle state. */
export async function loadProCards(supabase: any, opts: { availableNow?: boolean; ids?: string[]; limit?: number } = {}): Promise<ProCardData[]> {
  const { data: { user } } = await supabase.auth.getUser()
  let q = supabase.from('profiles').select('*').eq('role', 'pro')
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
  const [ps, av, busyRows, rat, cnt, cm] = await Promise.all([
    safe(() => supabase.from('pro_services').select('pro_id, services(name)').in('pro_id', ids)),
    safe(() => supabase.from('availability').select('pro_id, day_of_week, start_time, end_time').in('pro_id', ids)),
    safe(() => supabase.rpc('get_busy_times_for_pros', { p_pro_ids: ids, p_from: new Date(nowMs - 86400000).toISOString(), p_to: new Date(nowMs + 16 * 86400000).toISOString() })),
    safe(() => supabase.rpc('pro_rating_stats', { p_pro_ids: ids })),
    safe(() => supabase.rpc('pro_booking_counts', { p_pro_ids: ids })),
    user ? safe(() => supabase.from('circle_members').select('pro_id').eq('client_id', user.id)) : Promise.resolve([]),
  ])
  const by = <T,>(rows: any[], f: (r: any) => T) => { const m: Record<string, T[]> = {}; rows.forEach(r => { (m[r.pro_id] ||= []).push(f(r)) }); return m }
  const svc = by(ps, r => one(r.services)?.name as string)
  const avail = by(av, r => r)
  const busy = by(busyRows, r => ({ start: r.start_time, end: r.end_time }) as Busy)
  const rm = Object.fromEntries(rat.map((r: any) => [r.pro_id, r]))
  const cc = Object.fromEntries(cnt.map((r: any) => [r.pro_id, r.n]))
  const circ = new Set(cm.map((r: any) => r.pro_id))
  const today = ymdInTz(nowMs)

  return list.map((p: any): ProCardData => {
    const a = avail[p.id] || [], b = busy[p.id] || []
    const slots: number[] = []
    for (let i = 0; i <= 7 && slots.length < 3; i++) {
      const day = openSlotsForDate(addDays(today, i), a, b, 120, nowMs)
      for (const ms of day) { if (slots.length < 3) slots.push(ms) }
      if (slots.length) break // show times from the first day with openings, like a table-booking site
    }
    return {
      id: p.id, name: p.full_name || 'Pro', city: p.city || '', rate: p.hourly_rate ?? null, avatar: p.avatar_url || null,
      availableNow: !!p.available_now, services: (svc[p.id] || []).filter(Boolean), avail: a, slots,
      next: nextOpening(a, b, nowMs), rating: rm[p.id] && rm[p.id].n > 0 ? { avg: Number(rm[p.id].avg_rating), count: rm[p.id].n } : null,
      booked: cc[p.id] || 0, inCircle: circ.has(p.id),
    }
  })
}
