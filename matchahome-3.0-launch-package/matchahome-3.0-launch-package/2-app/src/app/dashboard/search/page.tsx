'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import CircleHeart from '@/components/circle-heart'
import { isHidden } from '@/lib/plans'
import { Busy, dayLabel, formatTimeMs, nextOpening, parseHM, ymdInTz } from '@/lib/scheduling'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TIMES: Record<string, [number, number]> = { Morning: [360, 720], Afternoon: [720, 1020], Evening: [1020, 1380] }
const one = (x: any) => (Array.isArray(x) ? x[0] : x)

export default function SearchPage() {
  const supabase = createClient()
  const [pros, setPros] = useState<any[]>([])
  const [services, setServices] = useState<Record<string, string[]>>({})
  const [certs, setCerts] = useState<Record<string, string[]>>({})
  const [avail, setAvail] = useState<Record<string, any[]>>({})
  const [busy, setBusy] = useState<Record<string, Busy[]>>({})
  const [circle, setCircle] = useState<Set<string>>(new Set())
  const [loading, setLoading] = useState(true)
  const [nowMs] = useState(() => Date.now())

  const [q, setQ] = useState('')
  const [service, setService] = useState('')
  const [nowOnly, setNowOnly] = useState(false)
  const [circleOnly, setCircleOnly] = useState(false)
  const [day, setDay] = useState('')
  const [time, setTime] = useState('')
  const [maxRate, setMaxRate] = useState('')
  const [sort, setSort] = useState('soonest')
  const [ready, setReady] = useState(false)
  const [showMore, setShowMore] = useState(false)

  // Load filters from the link (so a search can be shared), then everything else.
  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    setQ(p.get('q') || ''); setService(p.get('service') || ''); setNowOnly(p.get('now') === '1')
    setCircleOnly(p.get('circle') === '1'); setDay(p.get('day') || ''); setTime(p.get('time') || '')
    setMaxRate(p.get('rate') || ''); setSort(p.get('sort') || 'soonest')
    setShowMore(!!(p.get('day') || p.get('time') || p.get('rate')))
    setReady(true)
  }, [])

  useEffect(() => {
    if (!ready) return
    const p = new URLSearchParams()
    if (q) p.set('q', q); if (service) p.set('service', service); if (nowOnly) p.set('now', '1')
    if (circleOnly) p.set('circle', '1'); if (day) p.set('day', day); if (time) p.set('time', time)
    if (maxRate) p.set('rate', maxRate); if (sort !== 'soonest') p.set('sort', sort)
    window.history.replaceState(null, '', p.toString() ? `?${p}` : window.location.pathname)
  }, [ready, q, service, nowOnly, circleOnly, day, time, maxRate, sort])

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      const [prof, ps, pc, av, cm] = await Promise.all([
        supabase.from('profiles').select('*').eq('role', 'pro'),
        supabase.from('pro_services').select('pro_id, services(name)'),
        supabase.from('pro_certifications').select('pro_id, certifications(name)'),
        supabase.from('availability').select('pro_id, day_of_week, start_time, end_time'),
        user ? supabase.from('circle_members').select('pro_id').eq('client_id', user.id) : Promise.resolve({ data: [] as any[] }),
      ])
      const list = (prof.data || []).filter((p: any) => !isHidden(p))
      const group = (rows: any[] | null, key: string) => {
        const m: Record<string, string[]> = {}
        ;(rows || []).forEach((r: any) => { const n = one(r[key])?.name; if (n) (m[r.pro_id] ||= []).push(n) })
        return m
      }
      const a: Record<string, any[]> = {}
      ;(av.data || []).forEach((r: any) => { (a[r.pro_id] ||= []).push(r) })
      setPros(list); setServices(group(ps.data, 'services')); setCerts(group(pc.data, 'certifications')); setAvail(a)
      setCircle(new Set((cm.data || []).map((r: any) => r.pro_id)))
      setLoading(false)
      // Booked times (one call). If the database function is not installed yet, skip quietly.
      try {
        const { data } = await supabase.rpc('get_busy_times_for_pros', {
          p_pro_ids: list.map((p: any) => p.id),
          p_from: new Date(nowMs - 86400000).toISOString(),
          p_to: new Date(nowMs + 16 * 86400000).toISOString(),
        })
        const b: Record<string, Busy[]> = {}
        ;(data || []).forEach((r: any) => { (b[r.pro_id] ||= []).push({ start: r.start_time, end: r.end_time }) })
        setBusy(b)
      } catch {}
    }
    load()
  }, [])

  const serviceOptions = useMemo(() => [...new Set(Object.values(services).flat())].sort(), [services])
  const next = useMemo(() => {
    const m: Record<string, { ymd: string; ms: number } | null> = {}
    pros.forEach(p => { m[p.id] = nextOpening(avail[p.id] || [], busy[p.id] || [], nowMs) })
    return m
  }, [pros, avail, busy, nowMs])

  const results = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const r = pros.filter(p => {
      if (needle && ![p.full_name, p.city, p.bio, ...(services[p.id] || [])].some(v => (v || '').toLowerCase().includes(needle))) return false
      if (service && !(services[p.id] || []).includes(service)) return false
      if (nowOnly && !p.available_now) return false
      if (circleOnly && !circle.has(p.id)) return false
      if (maxRate && Number(p.hourly_rate || 0) > Number(maxRate)) return false
      if (day || time) {
        const ok = (avail[p.id] || []).some(s => {
          if (day && s.day_of_week !== day) return false
          if (!time) return true
          const [a, b] = TIMES[time]
          return parseHM(s.start_time) < b && parseHM(s.end_time) > a
        })
        if (!ok) return false
      }
      return true
    })
    const when = (p: any) => (p.available_now ? 0 : next[p.id]?.ms ?? Infinity)
    if (sort === 'soonest') r.sort((a, b) => when(a) - when(b))
    else if (sort === 'rate') r.sort((a, b) => (a.hourly_rate || 0) - (b.hourly_rate || 0))
    else r.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''))
    return r
  }, [pros, services, avail, circle, next, q, service, nowOnly, circleOnly, day, time, maxRate, sort])

  const active = [q, service, nowOnly, circleOnly, day, time, maxRate].some(Boolean)
  const clear = () => { setQ(''); setService(''); setNowOnly(false); setCircleOnly(false); setDay(''); setTime(''); setMaxRate('') }
  const chip = (on: boolean) =>
    `flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border whitespace-nowrap ${on ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]' : 'bg-white border-[#f0ebe3] text-gray-700'}`
  const sel = 'border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm bg-white'

  if (loading) return <p className="p-6">Loading Pros…</p>

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-1">Find Pros</h1>
      <p className="text-sm text-gray-500 mb-4" aria-live="polite">{results.length} {results.length === 1 ? 'Pro' : 'Pros'}</p>

      <input type="search" placeholder="Search name, city, or service…" value={q} onChange={e => setQ(e.target.value)}
        className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3 mb-3 text-sm" />

      <div className="filter-row flex gap-2 overflow-x-auto pb-3 mb-2 -mx-4 px-4 md:mx-0 md:px-0">
        <button onClick={() => setNowOnly(!nowOnly)} aria-pressed={nowOnly} className={chip(nowOnly)}>Available now</button>
        <button onClick={() => setCircleOnly(!circleOnly)} aria-pressed={circleOnly} className={chip(circleOnly)}>♥ In my Circle</button>
        {serviceOptions.map(s => (
          <button key={s} onClick={() => setService(service === s ? '' : s)} aria-pressed={service === s} className={chip(service === s)}>{s}</button>
        ))}
      </div>

      <button onClick={() => setShowMore(!showMore)} className="text-sm text-[#5c7d4e] font-medium mb-3">
        {showMore ? 'Fewer filters' : 'More filters: day, time, price'}
      </button>
      {showMore && (
        <div className="flex flex-wrap gap-2 mb-4">
          <select aria-label="Day" value={day} onChange={e => setDay(e.target.value)} className={sel}>
            <option value="">Any day</option>{DAYS.map(d => <option key={d}>{d}</option>)}
          </select>
          <select aria-label="Time of day" value={time} onChange={e => setTime(e.target.value)} className={sel}>
            <option value="">Any time</option>{Object.keys(TIMES).map(t => <option key={t}>{t}</option>)}
          </select>
          <select aria-label="Maximum hourly rate" value={maxRate} onChange={e => setMaxRate(e.target.value)} className={sel}>
            <option value="">Any price</option>{[20, 25, 30, 40, 50].map(r => <option key={r} value={r}>Up to ${r}/hr</option>)}
          </select>
        </div>
      )}

      <div className="flex items-center gap-2 mb-5 text-sm">
        <label htmlFor="sort" className="text-gray-500">Sort:</label>
        <select id="sort" value={sort} onChange={e => setSort(e.target.value)} className={sel}>
          <option value="soonest">Soonest available</option><option value="rate">Price: low to high</option><option value="name">Name</option>
        </select>
        {active && <button onClick={clear} className="ml-auto text-[#5c7d4e] font-medium">Clear filters</button>}
      </div>

      {results.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No Pros match those filters.</p>
          <p className="text-sm text-gray-400 mt-1">Try a different day or time, or raise your price limit.</p>
          <button onClick={clear} className="mt-3 text-[#5c7d4e] text-sm font-medium">Clear filters</button>
        </div>
      )}

      <div className="space-y-3">
        {results.map(p => {
          const n = next[p.id]
          const svc = (services[p.id] || []).slice(0, 3)
          return (
            <Link key={p.id} href={`/dashboard/pro/${p.id}`} className="block bg-white border border-[#f0ebe3] rounded-2xl p-4 hover:border-[#5c7d4e]">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-full bg-[#f0f7ed] overflow-hidden flex items-center justify-center text-lg font-medium text-[#5c7d4e] flex-shrink-0">
                  {p.avatar_url ? <Image src={p.avatar_url} alt="" width={56} height={56} className="object-cover" /> : (p.full_name || 'P')[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start gap-2">
                    <h2 className="font-semibold truncate">{p.full_name}</h2>
                    <CircleHeart proId={p.id} initial={circle.has(p.id)} onChange={a => setCircle(s => { const t = new Set(s); a ? t.add(p.id) : t.delete(p.id); return t })} />
                  </div>
                  <p className="text-sm text-gray-600">{p.city}{p.hourly_rate ? ` · $${p.hourly_rate}/hr` : ''}{(certs[p.id] || []).length ? ` · ${(certs[p.id] || []).length} cert${(certs[p.id] || []).length > 1 ? 's' : ''}` : ''}</p>
                  <div className="flex flex-wrap gap-1.5 mt-2">
                    {p.available_now && <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Available now</span>}
                    {n && <span className="text-xs bg-[#f0f7ed] text-[#5c7d4e] px-2 py-0.5 rounded-full">Next: {dayLabel(n.ymd, ymdInTz(nowMs))} {formatTimeMs(n.ms)}</span>}
                    {svc.map(s => <span key={s} className="text-xs border border-[#f0ebe3] text-gray-600 px-2 py-0.5 rounded-full">{s}</span>)}
                  </div>
                </div>
              </div>
            </Link>
          )
        })}
      </div>
    </div>
  )
}
