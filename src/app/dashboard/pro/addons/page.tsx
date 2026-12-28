'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
const box = 'border border-line rounded-xl px-3 py-2 bg-surface'
export default function ProAddons() {
  const supabase = createClient()
  const [rows, setRows] = useState<any[]>([]); const [label, setLabel] = useState(''); const [price, setPrice] = useState(''); const [msg, setMsg] = useState('')
  async function load() { const { data: { user } } = await supabase.auth.getUser(); if (!user) return; setRows((await supabase.from('pro_addons').select('*').eq('pro_id', user.id).order('label')).data || []) }
  useEffect(() => { load() }, []) // eslint-disable-line
  async function add() {
    const cents = Math.round(parseFloat(price) * 100); const { data: { user } } = await supabase.auth.getUser()
    if (!user || !label.trim() || !(cents >= 0)) return setMsg('Enter a name and a price.')
    const { error } = await supabase.from('pro_addons').insert({ pro_id: user.id, label: label.trim(), price_cents: cents })
    if (error) return setMsg(error.message); setLabel(''); setPrice(''); setMsg(''); load()
  }
  return (
    <div className="max-w-xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold">Your add-ons</h1>
      <p className="text-sm text-muted">Extras families can add to a booking, such as an extra child, an extra pet or a deep clean. You set the price.</p>
      <div className="flex gap-2"><input className={`${box} flex-1`} placeholder="Extra pet" value={label} maxLength={60} onChange={(e) => setLabel(e.target.value)} aria-label="Add-on name" />
        <input className={`${box} w-24`} placeholder="$10" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Price in dollars" />
        <button onClick={add} className="bg-matcha text-matcha-foreground rounded-full px-5 font-semibold">Add</button></div>
      {msg && <p className="text-sm" role="alert">{msg}</p>}
      <ul className="space-y-2">{rows.map((r) => <li key={r.id} className="flex justify-between bg-surface border border-line rounded-xl px-4 py-2"><span>{r.label} · ${(r.price_cents / 100).toFixed(2)}</span>
        <button className="text-sm text-muted" onClick={async () => { await supabase.from('pro_addons').update({ active: !r.active }).eq('id', r.id); load() }}>{r.active ? 'Turn off' : 'Turn on'}</button></li>)}</ul>
    </div>
  )
}
