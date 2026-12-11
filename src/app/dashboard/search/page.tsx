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
      const { data: bl } = user ? await supabase.from('blocks').select('blocked_id').eq('blocker_id', user.id) : { data: [] as any[] }
      const blocked = new Set((bl || []).map((r: any) => r.blocked_id))
      const list = (prof.data || []).filter((p: any) => !isHidden(p) && !blocked.has(p.id))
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
  const activeCount = [service, nowOnly, circleOnly, day, time, maxRate].filter(Boolean).length
  const clear = () => { setQ(''); setService(''); setNowOnly(false); setCircleOnly(false); setDay(''); setTime(''); setMaxRate('') }
  const sel = 'w-full border border-[#e8e0d5] rounded-xl px-3 py-2.5 text-base lg:text-sm bg-white'
  const label = 'block text-xs font-semibold uppercase tracking-wide text-gray-500 mb-1.5'
  const check = 'flex items-center gap-2.5 text-sm py-1.5 cursor-pointer'

  if (loading) return <div className="grid lg:grid-cols-[280px_1fr] gap-8"><div className="skeleton h-96 hidden lg:block" /><div className="space-y-3"><div className="skeleton h-28" /><div className="skeleton h-28" /><div className="skeleton h-28" /></div></div>

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h1 className="text-3xl font-semibold">Find Pros</h1>
          <p className="text-sm text-gray-500 mt-1" aria-live="polite">{results.length} {results.length === 1 ? 'Pro' : 'Pros'} available to book</p>
        </div>
        <button onClick={() => setShowMore(true)} className="lg:hidden border border-[#e8e0d5] bg-white rounded-full px-4 py-2 text-sm font-medium">
          Filters{activeCount ? ` (${activeCount})` : ''}
        </button>
      </div>

      <div className="lg:grid lg:grid-cols-[280px_1fr] lg:gap-8">
        <aside aria-label="Filters" className={`${showMore ? 'fixed inset-0 z-50 bg-white overflow-y-auto p-5 pb-28' : 'hidden'} lg:block lg:static lg:z-auto lg:bg-transparent lg:p-0 lg:overflow-visible lg:self-start lg:sticky lg:top-24`}>
          <div className="lg:bg-white lg:border lg:border-[#f0ebe3] lg:rounded-2xl lg:p-5 space-y-5">
            <div className="flex items-center justify-between lg:hidden"><h2 className="text-xl font-semibold">Filters</h2><button onClick={() => setShowMore(false)} className="text-sm text-[#5c7d4e] font-medium">Close</button></div>
            <div><label className={label} htmlFor="q">Search</label>
              <input id="q" type="search" placeholder="Name, city, or service" value={q} onChange={e => setQ(e.target.value)} className={sel} /></div>
            <div>
              <label className={check}><input type="checkbox" checked={nowOnly} onChange={e => setNowOnly(e.target.checked)} /> Available now</label>
              <label className={check}><input type="checkbox" checked={circleOnly} onChange={e => setCircleOnly(e.target.checked)} /> In my Circle</label>
            </div>
            {serviceOptions.length > 0 && (
              <div><label className={label} htmlFor="svc">Service</label>
                <select id="svc" value={service} onChange={e => setService(e.target.value)} className={sel}><option value="">Any service</option>{serviceOptions.map(s => <option key={s}>{s}</option>)}</select></div>
            )}
            <div className="grid grid-cols-2 gap-3">
              <div><label className={label} htmlFor="day">Day</label>
                <select id="day" value={day} onChange={e => setDay(e.target.value)} className={sel}><option value="">Any</option>{DAYS.map(d => <option key={d}>{d}</option>)}</select></div>
              <div><label className={label} htmlFor="tm">Time</label>
                <select id="tm" value={time} onChange={e => setTime(e.target.value)} className={sel}><option value="">Any</option>{Object.keys(TIMES).map(t => <option key={t}>{t}</option>)}</select></div>
            </div>
            <div><label className={label} htmlFor="rate">Price</label>
              <select id="rate" value={maxRate} onChange={e => setMaxRate(e.target.value)} className={sel}><option value="">Any price</option>{[20, 25, 30, 40, 50].map(r => <option key={r} value={r}>Up to ${r}/hr</option>)}</select></div>
            <div><label className={label} htmlFor="sort">Sort by</label>
              <select id="sort" value={sort} onChange={e => setSort(e.target.value)} className={sel}><option value="soonest">Soonest available</option><option value="rate">Price: low to high</option><option value="name">Name</option></select></div>
            {active && <button onClick={clear} className="text-sm text-[#5c7d4e] font-medium">Clear all filters</button>}
            <button onClick={() => setShowMore(false)} className="lg:hidden fixed bottom-4 inset-x-5 bg-[#5c7d4e] text-white py-3.5 rounded-xl font-medium shadow-lg">Show {results.length} {results.length === 1 ? 'Pro' : 'Pros'}</button>
          </div>
        </aside>

        <section>
          {results.length === 0 && (
            <div className="text-center py-16 bg-white border border-[#f0ebe3] rounded-2xl">
              <p className="text-gray-600">No Pros match those filters.</p>
              <p className="text-sm text-gray-400 mt-1">Try a different day or time, or raise your price limit.</p>
              <button onClick={clear} className="mt-3 text-[#5c7d4e] text-sm font-medium">Clear filters</button>
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
            {results.map(p => {
              const n = next[p.id]
              const svc = (services[p.id] || []).slice(0, 3)
              return (
                <Link key={p.id} href={`/dashboard/pro/${p.id}`} className="block bg-white border border-[#f0ebe3] rounded-2xl p-5 hover:border-[#5c7d4e] hover:shadow-sm">
                  <div className="flex items-start gap-4">
                    <div className="w-16 h-16 rounded-full bg-[#f0f7ed] overflow-hidden flex items-center justify-center text-xl font-medium text-[#5c7d4e] flex-shrink-0">
                      {p.avatar_url ? <Image src={p.avatar_url} alt="" width={64} height={64} className="object-cover w-full h-full" /> : (p.full_name || 'P')[0]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-start gap-2">
                        <h2 className="font-semibold text-lg truncate">{p.full_name}</h2>
                        <CircleHeart proId={p.id} initial={circle.has(p.id)} onChange={a => setCircle(s => { const t = new Set(s); a ? t.add(p.id) : t.delete(p.id); return t })} />
                      </div>
                      <p className="text-sm text-gray-600">{p.city}{p.hourly_rate ? ` · $${p.hourly_rate}/hr` : ''}{(certs[p.id] || []).length ? ` · ${(certs[p.id] || []).length} cert${(certs[p.id] || []).length > 1 ? 's' : ''}` : ''}</p>
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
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
        </section>
      </div>
    </div>
  )
}
