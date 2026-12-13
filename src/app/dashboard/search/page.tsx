'use client'

import { Suspense, useEffect, useMemo, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import ProCard from '@/components/pro-card'
import SearchBar from '@/components/search-bar'
import { ProCardData, loadProCards, slotsNear } from '@/lib/pro-data'
import { dayLabel, formatMinutes, parseHM, ymdInTz } from '@/lib/scheduling'

const PREFERENCES = ['Companionship', 'Household tasks', 'Mobility assistance', 'Personal care', 'Comfortable with pets', 'Reliable transportation', 'Non-smoker', 'College educated']

function SearchContent() {
  const supabase = createClient()
  const router = useRouter()
  const sp = useSearchParams()
  const get = (k: string) => sp.get(k) || ''
  const [cards, setCards] = useState<ProCardData[] | null>(null)
  const [open, setOpen] = useState(false)
  useEffect(() => { loadProCards(supabase).then(setCards) }, [])

  const date = get('date'), time = get('time'), duration = Number(get('duration') || 0)
  const service = get('service'), location = get('location'), people = get('people'), q = get('q').toLowerCase().trim()
  const nowOnly = get('now') === '1', circleOnly = get('circle') === '1', rate = get('rate'), sort = get('sort') || 'soonest'
  const prefs = get('prefs') ? get('prefs').split(',') : []
  const bundle = get('services') ? get('services').split(',').map(s => s.trim()).filter(Boolean) : []
  const around = time ? parseHM(time) : 540
  const hasWhen = !!date

  function update(patch: Record<string, string>) {
    const p = new URLSearchParams(sp.toString())
    Object.entries(patch).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    router.replace(`/dashboard/search?${p}`)
  }

  const { rows, hidden } = useMemo(() => {
    const out: { c: ProCardData; slots?: number[] }[] = []
    let none = 0
    for (const c of cards || []) {
      const hay = [c.name, c.city, ...c.services].join(' ').toLowerCase()
      if (q && !q.split(/\s+/).some(w => hay.includes(w))) continue
      if (service && !c.services.some(s => s.toLowerCase() === service.toLowerCase())) continue
      if (bundle.length && !bundle.every(b => c.services.some(s => s.toLowerCase() === b.toLowerCase()))) continue
      if (nowOnly && !c.availableNow) continue
      if (circleOnly && !c.inCircle) continue
      if (rate && Number(c.rate || 0) > Number(rate)) continue
      if (prefs.length && !prefs.every(p => c.prefs.includes(p))) continue
      if (hasWhen) {
        const slots = slotsNear(c, date, Math.max(duration, 1) * 60, around)
        if (!slots.length) { none++; continue }
        out.push({ c, slots })
      } else out.push({ c })
    }
    const city = location.toLowerCase()
    const boost = (c: ProCardData) => (city && c.city.toLowerCase().includes(city) ? 0 : 1)
    const target = hasWhen ? around : 0
    const when = (r: { c: ProCardData; slots?: number[] }) => (r.slots ? Math.abs(((r.slots[0] - Date.now()) % 86400000) - target) : r.c.availableNow ? 0 : r.c.next?.ms ?? Infinity)
    out.sort((a, b) => boost(a.c) - boost(b.c) || (sort === 'rating' ? (b.c.rating?.avg || 0) - (a.c.rating?.avg || 0) : sort === 'rate' ? (a.c.rate || 0) - (b.c.rate || 0) : sort === 'name' ? a.c.name.localeCompare(b.c.name) : when(a) - when(b)))
    return { rows: out, hidden: none }
  }, [cards, q, service, bundle.join('|'), nowOnly, circleOnly, rate, prefs.join('|'), hasWhen, date, duration, around, location, sort])

  const active = [service, nowOnly, circleOnly, rate, prefs.length, q].some(Boolean)
  const pill = 'border border-line bg-surface rounded-full px-4 py-2.5 text-sm font-medium text-ink'
  const tog = (on: boolean) => `shrink-0 rounded-full px-4 py-2.5 text-sm font-medium border ${on ? 'bg-matcha text-matcha-foreground border-matcha' : 'bg-surface text-ink border-line'}`
  const summary = hasWhen ? `${dayLabel(date, ymdInTz(Date.now()))} around ${formatMinutes(around)}${duration ? ` for ${duration} hour${duration > 1 ? 's' : ''}` : ''}` : ''

  return (
    <div className="max-w-7xl mx-auto">
      <SearchBar key={sp.toString()} services={[...new Set((cards || []).flatMap(c => c.services))].sort()}
        initial={{ ...(date && { date }), ...(time && { time }), ...(duration && { duration: String(duration) }), service, ...(location && { location }), ...(people && { people }) } as any}
        onSearch={v => update({ date: v.date, time: v.time, duration: v.duration, service: v.service, location: v.location.trim(), people: v.service === 'Childcare' ? v.people : '' })} />

      <div className="sticky top-16 z-30 bg-canvas/95 backdrop-blur py-4 -mx-4 px-4 sm:mx-0 sm:px-0">
        <div className="filter-scroll pb-1">
          <button onClick={() => update({ now: nowOnly ? '' : '1' })} aria-pressed={nowOnly} className={tog(nowOnly)}>Available now</button>
          <button onClick={() => update({ circle: circleOnly ? '' : '1' })} aria-pressed={circleOnly} className={tog(circleOnly)}>In my Circle</button>
          <select aria-label="Price" value={rate} onChange={e => update({ rate: e.target.value })} className={pill}><option value="">Any price</option>{[20, 25, 30, 40, 50].map(r => <option key={r} value={r}>Up to ${r}/hr</option>)}</select>
          <select aria-label="Sort" value={sort} onChange={e => update({ sort: e.target.value === 'soonest' ? '' : e.target.value })} className={pill}><option value="soonest">Best match</option><option value="rating">Top rated</option><option value="rate">Lowest price</option><option value="name">Name</option></select>
          <button onClick={() => setOpen(!open)} aria-expanded={open} className={tog(prefs.length > 0)}>Preferences{prefs.length ? ` (${prefs.length})` : ''}</button>
          {active && <button onClick={() => router.replace('/dashboard/search')} className="shrink-0 px-3 text-sm font-semibold text-matcha">Clear</button>}
        </div>
        {open && (
          <div className="mt-3 flex flex-wrap gap-2">
            {PREFERENCES.map(p => { const on = prefs.includes(p); return <button key={p} aria-pressed={on} onClick={() => update({ prefs: (on ? prefs.filter(x => x !== p) : [...prefs, p]).join(',') })} className={tog(on)}>{p}</button> })}
          </div>
        )}
      </div>

      <h1 className="text-xl sm:text-2xl font-semibold mt-2" aria-live="polite">
        {cards ? `${rows.length} ${rows.length === 1 ? 'Pro' : 'Pros'}${summary ? ` available ${summary}` : ''}${service ? ` · ${service}` : ''}` : 'Loading…'}
      </h1>

      {cards === null ? <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-5">{[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-96" />)}</div>
        : rows.length === 0 ? (
          <div className="text-center py-20 bg-surface border border-line rounded-3xl mt-5">
            <p className="font-semibold text-lg">No Pros match that search</p>
            <p className="text-muted mt-1">Try another day or time, a shorter visit, or fewer filters.</p>
            <button onClick={() => router.replace('/dashboard/search')} className="mt-4 bg-matcha text-matcha-foreground font-semibold px-5 py-2.5 rounded-full">Clear search</button>
          </div>
        ) : (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 mt-5">
            {rows.map(r => <ProCard key={r.c.id} c={r.c} slots={r.slots} duration={duration || undefined} people={people || undefined}
              onCircle={(id, a) => setCards(prev => prev && prev.map(x => (x.id === id ? { ...x, inCircle: a } : x)))} />)}
          </div>
        )}
      {hasWhen && hidden > 0 && <p className="text-sm text-muted mt-6">{hidden} more Pro{hidden > 1 ? 's have' : ' has'} no openings then. <button onClick={() => update({ date: '', time: '', duration: '' })} className="text-matcha font-semibold underline">Show all Pros</button></p>}
    </div>
  )
}

export default function SearchPage() {
  return <Suspense fallback={<div className="skeleton h-96" />}><SearchContent /></Suspense>
}
