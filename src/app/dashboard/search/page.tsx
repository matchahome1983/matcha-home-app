'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import ProCard from '@/components/pro-card'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import { parseHM } from '@/lib/scheduling'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const TIMES: Record<string, [number, number]> = { Morning: [360, 720], Afternoon: [720, 1020], Evening: [1020, 1380] }

export default function SearchPage() {
  const supabase = createClient()
  const [cards, setCards] = useState<ProCardData[] | null>(null)
  const [q, setQ] = useState(''); const [service, setService] = useState(''); const [day, setDay] = useState('')
  const [time, setTime] = useState(''); const [maxRate, setMaxRate] = useState(''); const [sort, setSort] = useState('soonest')
  const [nowOnly, setNowOnly] = useState(false); const [circleOnly, setCircleOnly] = useState(false); const [ready, setReady] = useState(false)

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    setQ(p.get('q') || ''); setService(p.get('service') || ''); setDay(p.get('day') || ''); setTime(p.get('time') || '')
    setMaxRate(p.get('rate') || ''); setSort(p.get('sort') || 'soonest'); setNowOnly(p.get('now') === '1'); setCircleOnly(p.get('circle') === '1')
    setReady(true)
    loadProCards(supabase).then(setCards)
  }, [])
  useEffect(() => {
    if (!ready) return
    const p = new URLSearchParams()
    if (q) p.set('q', q); if (service) p.set('service', service); if (day) p.set('day', day); if (time) p.set('time', time)
    if (maxRate) p.set('rate', maxRate); if (sort !== 'soonest') p.set('sort', sort); if (nowOnly) p.set('now', '1'); if (circleOnly) p.set('circle', '1')
    window.history.replaceState(null, '', p.toString() ? `?${p}` : window.location.pathname)
  }, [ready, q, service, day, time, maxRate, sort, nowOnly, circleOnly])

  const serviceOptions = useMemo(() => [...new Set((cards || []).flatMap(c => c.services))].sort(), [cards])
  const results = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const r = (cards || []).filter(c => {
      if (needle && ![c.name, c.city, ...c.services].some(v => (v || '').toLowerCase().includes(needle))) return false
      if (service && !c.services.includes(service)) return false
      if (nowOnly && !c.availableNow) return false
      if (circleOnly && !c.inCircle) return false
      if (maxRate && Number(c.rate || 0) > Number(maxRate)) return false
      if (day || time) {
        const ok = c.avail.some(s => {
          if (day && s.day_of_week !== day) return false
          if (!time) return true
          const [a, b] = TIMES[time]; return parseHM(s.start_time) < b && parseHM(s.end_time) > a
        })
        if (!ok) return false
      }
      return true
    })
    const when = (c: ProCardData) => (c.availableNow ? 0 : c.next?.ms ?? Infinity)
    if (sort === 'soonest') r.sort((a, b) => when(a) - when(b))
    else if (sort === 'rate') r.sort((a, b) => (a.rate || 0) - (b.rate || 0))
    else if (sort === 'rating') r.sort((a, b) => (b.rating?.avg || 0) - (a.rating?.avg || 0))
    else r.sort((a, b) => a.name.localeCompare(b.name))
    return r
  }, [cards, q, service, day, time, maxRate, sort, nowOnly, circleOnly])

  const active = [q, service, day, time, maxRate, nowOnly, circleOnly].some(Boolean)
  const clear = () => { setQ(''); setService(''); setDay(''); setTime(''); setMaxRate(''); setNowOnly(false); setCircleOnly(false) }
  const pill = 'border border-line bg-surface rounded-full px-4 py-2.5 text-sm font-medium text-ink'
  const tog = (on: boolean) => `shrink-0 rounded-full px-4 py-2.5 text-sm font-medium border ${on ? 'bg-matcha text-matcha-foreground border-matcha' : 'bg-surface text-ink border-line'}`

  return (
    <div className="max-w-7xl mx-auto">
      <h1 className="text-3xl sm:text-4xl font-semibold">Find Pros</h1>
      <p className="text-muted mt-1" aria-live="polite">{cards ? `${results.length} ${results.length === 1 ? 'Pro' : 'Pros'}` : 'Loading…'}</p>

      <div className="sticky top-16 z-30 bg-canvas/95 backdrop-blur py-4 -mx-4 px-4 sm:mx-0 sm:px-0">
        <input type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name, city, or service" aria-label="Search"
          className="w-full bg-surface border border-line rounded-full px-5 py-3 text-base mb-3 focus:outline-none focus:border-matcha" />
        <div className="filter-scroll pb-1">
          <button onClick={() => setNowOnly(!nowOnly)} aria-pressed={nowOnly} className={tog(nowOnly)}>Available now</button>
          <button onClick={() => setCircleOnly(!circleOnly)} aria-pressed={circleOnly} className={tog(circleOnly)}>In my Circle</button>
          <select aria-label="Service" value={service} onChange={e => setService(e.target.value)} className={pill}><option value="">Any service</option>{serviceOptions.map(s => <option key={s}>{s}</option>)}</select>
          <select aria-label="Day" value={day} onChange={e => setDay(e.target.value)} className={pill}><option value="">Any day</option>{DAYS.map(d => <option key={d}>{d}</option>)}</select>
          <select aria-label="Time of day" value={time} onChange={e => setTime(e.target.value)} className={pill}><option value="">Any time</option>{Object.keys(TIMES).map(t => <option key={t}>{t}</option>)}</select>
          <select aria-label="Price" value={maxRate} onChange={e => setMaxRate(e.target.value)} className={pill}><option value="">Any price</option>{[20, 25, 30, 40, 50].map(r => <option key={r} value={r}>Up to ${r}/hr</option>)}</select>
          <select aria-label="Sort" value={sort} onChange={e => setSort(e.target.value)} className={pill}><option value="soonest">Soonest</option><option value="rating">Top rated</option><option value="rate">Lowest price</option><option value="name">Name</option></select>
          {active && <button onClick={clear} className="shrink-0 px-3 text-sm font-semibold text-matcha">Clear</button>}
        </div>
      </div>

      {cards === null ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-2">{[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-80" />)}</div>
      ) : results.length === 0 ? (
        <div className="text-center py-20 bg-surface border border-line rounded-2xl mt-2">
          <p className="font-semibold text-lg">No Pros match those filters</p>
          <p className="text-muted mt-1">Try a different day or time, or raise your price limit.</p>
          <button onClick={clear} className="mt-4 bg-matcha text-matcha-foreground font-semibold px-5 py-2.5 rounded-full">Clear filters</button>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-2">
          {results.map(c => <ProCard key={c.id} c={c} onCircle={(id, a) => setCards(prev => prev && prev.map(x => x.id === id ? { ...x, inCircle: a } : x))} />)}
        </div>
      )}
    </div>
  )
}
