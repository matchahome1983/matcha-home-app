'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const box = 'border border-line rounded-xl px-3 py-2 bg-surface w-full'
export default function ProSettingsPage() {
  const supabase = createClient()
  const [uid, setUid] = useState('')
  const [s, setS] = useState({ min_notice_hours: 2, buffer_minutes: 15, travel_radius_miles: '' as any, travel_fee_cents: 0, same_day_ok: false })
  const [off, setOff] = useState<any[]>([])
  const [from, setFrom] = useState(''); const [to, setTo] = useState(''); const [note, setNote] = useState('')
  const [feed, setFeed] = useState(''); const [msg, setMsg] = useState('')

  async function load() {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return
    setUid(user.id)
    const { data } = await supabase.from('pro_settings').select('*').eq('pro_id', user.id).maybeSingle()
    if (data) setS({ ...data, travel_radius_miles: data.travel_radius_miles ?? '' })
    const t = await supabase.from('pro_time_off').select('*').eq('pro_id', user.id).gte('ends_at', new Date().toISOString()).order('starts_at')
    setOff(t.data || [])
    const c = await supabase.from('calendar_tokens').select('token').eq('user_id', user.id).maybeSingle()
    if (c.data?.token) setFeed(`${location.origin}/api/calendar/${c.data.token}.ics`)
  }
  useEffect(() => { load() }, []) // eslint-disable-line

  async function save() {
    const { error } = await supabase.from('pro_settings').upsert({ pro_id: uid, min_notice_hours: +s.min_notice_hours, buffer_minutes: +s.buffer_minutes, travel_radius_miles: s.travel_radius_miles === '' ? null : +s.travel_radius_miles, travel_fee_cents: Math.round(+s.travel_fee_cents), same_day_ok: s.same_day_ok, updated_at: new Date().toISOString() })
    setMsg(error ? error.message : 'Saved.')
  }
  async function addOff() {
    if (!from || !to) return setMsg('Choose a start and end.')
    const { error } = await supabase.from('pro_time_off').insert({ pro_id: uid, starts_at: new Date(from).toISOString(), ends_at: new Date(to).toISOString(), note: note || null })
    if (error) return setMsg(error.message)
    setFrom(''); setTo(''); setNote(''); load()
  }
  async function newFeed() { const { data } = await supabase.rpc('regenerate_calendar_token'); if (data) setFeed(`${location.origin}/api/calendar/${data}.ics`) }
  const link = uid ? `${typeof location !== 'undefined' ? location.origin : ''}/dashboard/pro/${uid}` : ''

  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold">Booking settings</h1>
      <section className="bg-surface border border-line rounded-2xl p-5 grid gap-3 sm:grid-cols-2">
        <label className="text-sm">Minimum notice (hours)<input className={box} type="number" min={0} max={168} value={s.min_notice_hours} onChange={(e) => setS({ ...s, min_notice_hours: +e.target.value })} /></label>
        <label className="text-sm">Buffer between jobs (minutes)<input className={box} type="number" min={0} max={120} value={s.buffer_minutes} onChange={(e) => setS({ ...s, buffer_minutes: +e.target.value })} /></label>
        <label className="text-sm">Travel radius (miles)<input className={box} type="number" min={0} max={100} value={s.travel_radius_miles} onChange={(e) => setS({ ...s, travel_radius_miles: e.target.value })} /></label>
        <label className="text-sm">Travel fee (cents)<input className={box} type="number" min={0} max={10000} value={s.travel_fee_cents} onChange={(e) => setS({ ...s, travel_fee_cents: +e.target.value })} /></label>
        <label className="text-sm flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={s.same_day_ok} onChange={(e) => setS({ ...s, same_day_ok: e.target.checked })} /> Tell me about same-day requests nearby</label>
        <button onClick={save} className="bg-matcha text-matcha-foreground rounded-full px-6 py-2.5 font-semibold sm:col-span-2 w-fit">Save</button>
      </section>
      <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Time off</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          <label className="text-sm">From<input className={box} type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} /></label>
          <label className="text-sm">Until<input className={box} type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} /></label>
        </div>
        <input className={box} placeholder="Private note (optional)" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" />
        <button onClick={addOff} className="border border-matcha text-matcha-strong rounded-full px-5 py-2 text-sm font-semibold">Block these times</button>
        <ul className="text-sm space-y-1">{off.map((t) => <li key={t.id} className="flex justify-between"><span>{new Date(t.starts_at).toLocaleString()} to {new Date(t.ends_at).toLocaleString()}{t.note ? ` · ${t.note}` : ''}</span><button className="text-muted" onClick={async () => { await supabase.from('pro_time_off').delete().eq('id', t.id); load() }}>Remove</button></li>)}</ul>
      </section>
      <section className="bg-surface border border-line rounded-2xl p-5 space-y-2">
        <h2 className="font-semibold">Your calendar feed</h2>
        <p className="text-sm text-muted">Add this link to Google or Apple Calendar to see your confirmed bookings there. Anyone with the link can see times and first names, so keep it private.</p>
        {feed ? <input readOnly className={box} value={feed} onFocus={(e) => e.target.select()} aria-label="Calendar feed link" /> : null}
        <button onClick={newFeed} className="border border-line rounded-full px-5 py-2 text-sm font-semibold">{feed ? 'Create a new link (the old one stops working)' : 'Create my calendar link'}</button>
      </section>
      <section className="bg-surface border border-line rounded-2xl p-5 space-y-2">
        <h2 className="font-semibold">Your profile link</h2>
        <p className="text-sm text-muted">Share it with families you already work with. They sign in to see your page.</p>
        {link && <input readOnly className={box} value={link} onFocus={(e) => e.target.select()} aria-label="Profile link" />}
      </section>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </div>
  )
}
