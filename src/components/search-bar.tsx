'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { IconCalendar, IconClock, IconPin, IconSearch, IconUsers } from '@/components/icons'
import { addDays, formatMinutes, ymdInTz } from '@/lib/scheduling'

export type SearchValues = { date: string; time: string; duration: string; service: string; location: string; people: string }
const TIMES = Array.from({ length: 33 }, (_, i) => 360 + i * 30) // 6:00 AM to 10:00 PM
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

/** The OpenTable-style search card: date, time, length, service, place. Used on Home and on Find Pros. */
export default function SearchBar({ initial, services, onSearch }: { initial?: Partial<SearchValues>; services: string[]; onSearch?: (v: SearchValues) => void }) {
  const router = useRouter()
  const today = ymdInTz(Date.now())
  const [tab, setTab] = useState<'search' | 'describe'>('search')
  const [v, setV] = useState<SearchValues>({ date: today, time: '09:00', duration: '3', service: '', location: 'Granite Bay', people: '2', ...initial })
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const set = (k: keyof SearchValues) => (e: React.ChangeEvent<any>) => setV(p => ({ ...p, [k]: e.target.value }))

  function go(e: React.FormEvent) {
    e.preventDefault()
    if (onSearch) { onSearch(v); return }
    const p = new URLSearchParams({ date: v.date, time: v.time, duration: v.duration })
    if (v.service) p.set('service', v.service)
    if (v.location.trim()) p.set('location', v.location.trim())
    if (v.service === 'Childcare') p.set('people', v.people)
    router.push(`/dashboard/search?${p}`)
  }

  async function describe() {
    if (!text.trim()) return
    setBusy(true); setErr('')
    try {
      const res = await fetch('/api/parse-need', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text }) })
      if (res.status === 401) { router.push('/login'); return }
      const f = await res.json()
      const p = new URLSearchParams()
      if (f.service) p.set('service', f.service)
      if (f.location) p.set('location', f.location)
      if (f.people) p.set('people', String(f.people))
      if (f.timePreference) p.set('time', f.timePreference === 'morning' ? '09:00' : f.timePreference === 'afternoon' ? '13:00' : '18:00')
      p.set('q', f.keywords?.length ? f.keywords.join(' ') : text)
      router.push(`/dashboard/search?${p}`)
    } catch { setErr('Something went wrong. Try the Search tab instead.') } finally { setBusy(false) }
  }

  const days = Array.from({ length: 30 }, (_, i) => addDays(today, i))
  const field = 'w-full bg-transparent pl-10 pr-3 py-3.5 text-[15px] appearance-none focus:outline-none focus:bg-surface-subtle'
  const wrap = 'relative border-b md:border-b-0 md:border-r border-line last:border-0'
  const icon = 'absolute left-3.5 top-1/2 -translate-y-1/2 text-muted pointer-events-none'
  return (
    <div className="bg-surface border border-line rounded-3xl shadow-sm p-4 sm:p-6">
      <div className="flex justify-center gap-2 mb-5" role="tablist">
        {(['search', 'describe'] as const).map(t => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`px-5 py-2 rounded-full text-sm font-semibold ${tab === t ? 'bg-matcha text-matcha-foreground' : 'bg-surface-subtle text-ink'}`}>{t === 'search' ? 'Search' : 'Describe in your own words'}</button>
        ))}
      </div>
      {tab === 'search' ? (
        <form onSubmit={go} className="grid md:grid-cols-[1.1fr_1fr_1fr_1.2fr_1.4fr_auto] border border-line rounded-2xl overflow-hidden bg-surface">
          <div className={wrap}><IconCalendar className={icon} /><label className="sr-only" htmlFor="sb-d">Date</label>
            <select id="sb-d" value={v.date} onChange={set('date')} className={field}>{days.map(d => <option key={d} value={d}>{new Date(d + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}{d === today ? ' (Today)' : ''}</option>)}</select></div>
          <div className={wrap}><IconClock className={icon} /><label className="sr-only" htmlFor="sb-t">Time</label>
            <select id="sb-t" value={v.time} onChange={set('time')} className={field}>{TIMES.map(m => <option key={m} value={hhmm(m)}>{formatMinutes(m)}</option>)}</select></div>
          <div className={wrap}><IconClock className={icon} /><label className="sr-only" htmlFor="sb-l">Length</label>
            <select id="sb-l" value={v.duration} onChange={set('duration')} className={field}>{[1, 2, 3, 4, 5, 6, 8].map(h => <option key={h} value={h}>{h} hour{h > 1 ? 's' : ''}</option>)}</select></div>
          <div className={wrap}><IconSearch className={icon} /><label className="sr-only" htmlFor="sb-s">Service</label>
            <select id="sb-s" value={v.service} onChange={set('service')} className={field}><option value="">Any service</option>{services.map(s => <option key={s}>{s}</option>)}</select></div>
          <div className={wrap}><IconPin className={icon} /><label className="sr-only" htmlFor="sb-p">Location</label>
            <input id="sb-p" value={v.location} onChange={set('location')} placeholder="City or area" className={field} /></div>
          <button className="bg-matcha hover:bg-matcha-strong text-matcha-foreground font-semibold px-8 py-3.5">Let’s go</button>
          {v.service === 'Childcare' && (
            <div className="md:col-span-6 relative border-t border-line"><IconUsers className={icon} /><label className="sr-only" htmlFor="sb-n">Children</label>
              <select id="sb-n" value={v.people} onChange={set('people')} className={field}>{[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n} child{n > 1 ? 'ren' : ''}</option>)}</select></div>
          )}
        </form>
      ) : (
        <div className="space-y-3">
          <textarea value={text} onChange={e => setText(e.target.value)} rows={3} maxLength={300} aria-label="Describe what you need"
            placeholder="For example: someone Saturday morning to watch my two kids while I run errands" className="w-full border border-line rounded-2xl bg-surface px-4 py-3 text-base" />
          {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
          <button onClick={describe} disabled={busy || !text.trim()} className="bg-matcha text-matcha-foreground font-semibold px-8 py-3 rounded-full disabled:opacity-50">{busy ? 'Finding Pros…' : 'Find Pros'}</button>
        </div>
      )}
    </div>
  )
}
