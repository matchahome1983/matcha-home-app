'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

const box = 'w-full border border-line rounded-xl px-3 py-2 bg-surface text-sm'
const empty = { placement: 'home', sponsor_name: '', title: '', body: '', cta: 'Learn more', link_url: 'https://', image_url: '' }

export default function PromotionsPage() {
  const sb = createClient()
  const { confirm } = useToast()
  const [slots, setSlots] = useState<any[]>([])
  const [f, setF] = useState<any>(empty)
  const [proId, setProId] = useState('')
  const [days, setDays] = useState(7)
  const [msg, setMsg] = useState('')

  async function load() {
    const { data } = await sb.from('partner_slots').select('*').order('created_at', { ascending: false })
    setSlots(data || [])
  }
  useEffect(() => { load() }, [])

  async function add(e: React.FormEvent) {
    e.preventDefault()
    const { error } = await sb.from('partner_slots').insert({ ...f, body: f.body || null, image_url: f.image_url || null })
    setMsg(error ? 'Could not save: ' + error.message : 'Saved. Lite families will see it.')
    if (!error) { setF(empty); load() }
  }
  async function toggle(s: any) { await sb.from('partner_slots').update({ active: !s.active }).eq('id', s.id); load() }
  async function remove(s: any) { if (await confirm('Delete this partner offer?', { yes: 'Delete', danger: true })) { await sb.from('partner_slots').delete().eq('id', s.id); load() } }
  async function grant(e: React.FormEvent) {
    e.preventDefault()
    const { data, error } = await sb.rpc('admin_grant_spotlight', { p_pro: proId.trim(), p_days: days })
    setMsg(error ? 'Could not grant: ' + error.message : data || 'Spotlight granted.')
  }

  return (
    <div className="max-w-3xl space-y-8">
      <h1 className="text-3xl font-semibold">Promotions</h1>
      <p className="text-sm text-muted -mt-4">Want to see how sponsored placements look before you add one? Add <code>?ads=1</code> to any dashboard address (for example, the home page or Search). Samples show only in your browser. Use <code>?ads=0</code> to turn them off.</p>
      {msg && <p role="status" className="text-sm bg-sage-soft rounded-xl px-3 py-2">{msg}</p>}

      <section className="bg-surface border border-line rounded-3xl p-5">
        <h2 className="font-semibold mb-1">Partner offers</h2>
        <p className="text-sm text-muted mb-4">Shown to Lite families only, always labelled Sponsored. Plus members never see them. Use local, family-friendly businesses.</p>
        <form onSubmit={add} className="grid sm:grid-cols-2 gap-3">
          <label className="text-xs text-muted">Where<select className={box} value={f.placement} onChange={e => setF({ ...f, placement: e.target.value })}><option value="home">Home page</option><option value="search">Search page</option></select></label>
          <label className="text-xs text-muted">Sponsor name<input required maxLength={60} className={box} value={f.sponsor_name} onChange={e => setF({ ...f, sponsor_name: e.target.value })} /></label>
          <label className="text-xs text-muted sm:col-span-2">Headline<input required maxLength={90} className={box} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></label>
          <label className="text-xs text-muted sm:col-span-2">Short text (optional)<input maxLength={200} className={box} value={f.body} onChange={e => setF({ ...f, body: e.target.value })} /></label>
          <label className="text-xs text-muted">Button text<input required maxLength={30} className={box} value={f.cta} onChange={e => setF({ ...f, cta: e.target.value })} /></label>
          <label className="text-xs text-muted">Link (https only)<input required type="url" className={box} value={f.link_url} onChange={e => setF({ ...f, link_url: e.target.value })} /></label>
          <label className="text-xs text-muted sm:col-span-2">Image link (optional, https)<input type="url" className={box} value={f.image_url} onChange={e => setF({ ...f, image_url: e.target.value })} /></label>
          <button className="sm:col-span-2 bg-matcha text-matcha-foreground font-semibold rounded-full py-2.5">Add offer</button>
        </form>
        <ul className="mt-5 divide-y divide-line">
          {slots.map(s => (
            <li key={s.id} className="py-3 flex items-center gap-3 text-sm">
              <div className="flex-1 min-w-0"><p className="font-medium truncate">{s.sponsor_name}: {s.title}</p><p className="text-xs text-muted">{s.placement} · {s.impressions} views · {s.clicks} clicks · {s.active ? 'live' : 'paused'}</p></div>
              <button onClick={() => toggle(s)} className="text-matcha font-semibold">{s.active ? 'Pause' : 'Resume'}</button>
              <button onClick={() => remove(s)} className="text-red-700">Delete</button>
            </li>
          ))}
          {!slots.length && <li className="py-3 text-sm text-muted">No offers yet. Lite families see none until you add one.</li>}
        </ul>
      </section>

      <section className="bg-surface border border-line rounded-3xl p-5">
        <h2 className="font-semibold mb-1">Grant a free Spotlight</h2>
        <p className="text-sm text-muted mb-3">For launch partners and thank-yous. Paste the Pro's ID from the Users page.</p>
        <form onSubmit={grant} className="flex flex-wrap gap-3 items-end">
          <label className="text-xs text-muted flex-1 min-w-56">Pro ID<input required className={box} value={proId} onChange={e => setProId(e.target.value)} /></label>
          <label className="text-xs text-muted">Days<select className={box} value={days} onChange={e => setDays(Number(e.target.value))}>{[7, 14, 30, 60].map(d => <option key={d}>{d}</option>)}</select></label>
          <button className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2.5">Grant</button>
        </form>
      </section>
    </div>
  )
}
