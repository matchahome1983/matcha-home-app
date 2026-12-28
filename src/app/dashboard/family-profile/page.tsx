'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Kid = { name: string; age?: string; notes?: string }
type Addr = { label: string; address: string; notes?: string }
const box = 'w-full border border-line rounded-xl px-3 py-2 bg-surface'

export default function FamilyProfilePage() {
  const supabase = createClient()
  const [f, setF] = useState<any>({ kids: [], pets: [], addresses: [] })
  const [msg, setMsg] = useState('')
  useEffect(() => { supabase.from('family_profiles').select('*').maybeSingle().then(({ data }) => data && setF({ ...data, kids: data.kids || [], pets: data.pets || [], addresses: data.addresses || [] })) }, []) // eslint-disable-line
  const set = (k: string, v: any) => setF((p: any) => ({ ...p, [k]: v }))
  const upd = (k: 'kids' | 'pets' | 'addresses', i: number, patch: any) => set(k, f[k].map((x: any, j: number) => (j === i ? { ...x, ...patch } : x)))
  const del = (k: 'kids' | 'pets' | 'addresses', i: number) => set(k, f[k].filter((_: any, j: number) => j !== i))

  async function save() {
    setMsg('')
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return
    const { error } = await supabase.from('family_profiles').upsert({
      user_id: user.id, emergency_name: f.emergency_name || null, emergency_phone: f.emergency_phone || null,
      kids: f.kids, pets: f.pets, allergies: f.allergies || null, routines: f.routines || null, house_notes: f.house_notes || null,
      addresses: f.addresses, updated_at: new Date().toISOString(),
    })
    setMsg(error ? error.message : 'Saved.')
  }
  const People = ({ k, title, hint }: { k: 'kids' | 'pets'; title: string; hint: string }) => (
    <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
      <h2 className="font-semibold">{title}</h2>
      {f[k].map((x: Kid, i: number) => (
        <div key={i} className="grid grid-cols-[1fr_5rem_auto] gap-2 items-center">
          <input className={box} placeholder="Name" value={x.name} onChange={(e) => upd(k, i, { name: e.target.value })} aria-label="Name" />
          <input className={box} placeholder="Age" value={x.age || ''} onChange={(e) => upd(k, i, { age: e.target.value })} aria-label="Age" />
          <button type="button" onClick={() => del(k, i)} className="text-sm text-muted" aria-label="Remove">Remove</button>
          <input className={`${box} col-span-3`} placeholder={hint} value={x.notes || ''} onChange={(e) => upd(k, i, { notes: e.target.value })} aria-label="Notes" />
        </div>
      ))}
      <button type="button" onClick={() => set(k, [...f[k], { name: '' }])} className="text-sm font-semibold text-matcha">+ Add</button>
    </section>
  )
  return (
    <div className="max-w-2xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold">Family profile</h1>
      <p className="text-sm text-muted">Saved once, used for every booking. Your Pro sees the safety details only after they confirm. Saved addresses are never shared.</p>
      <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Emergency contact</h2>
        <input className={box} placeholder="Name" value={f.emergency_name || ''} onChange={(e) => set('emergency_name', e.target.value)} aria-label="Emergency contact name" />
        <input className={box} placeholder="Phone" inputMode="tel" value={f.emergency_phone || ''} onChange={(e) => set('emergency_phone', e.target.value)} aria-label="Emergency contact phone" />
      </section>
      <People k="kids" title="Children" hint="Allergies, bedtime, favorites…" />
      <People k="pets" title="Pets" hint="Feeding, medication, quirks…" />
      <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Good to know</h2>
        <textarea className={box} rows={2} placeholder="Allergies" value={f.allergies || ''} onChange={(e) => set('allergies', e.target.value)} aria-label="Allergies" />
        <textarea className={box} rows={2} placeholder="Routines (meals, bedtime, screen time)" value={f.routines || ''} onChange={(e) => set('routines', e.target.value)} aria-label="Routines" />
        <textarea className={box} rows={2} placeholder="House notes (where things are, house rules)" value={f.house_notes || ''} onChange={(e) => set('house_notes', e.target.value)} aria-label="House notes" />
      </section>
      <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
        <h2 className="font-semibold">Saved addresses</h2>
        {f.addresses.map((a: Addr, i: number) => (
          <div key={i} className="space-y-2">
            <input className={box} placeholder="Label (Home)" value={a.label} onChange={(e) => upd('addresses', i, { label: e.target.value })} aria-label="Label" />
            <input className={box} placeholder="Street, city" value={a.address} onChange={(e) => upd('addresses', i, { address: e.target.value })} aria-label="Address" />
            <input className={box} placeholder="Gate code, parking, which door" value={a.notes || ''} onChange={(e) => upd('addresses', i, { notes: e.target.value })} aria-label="Gate and parking notes" />
            <button type="button" onClick={() => del('addresses', i)} className="text-sm text-muted">Remove</button>
          </div>
        ))}
        <button type="button" onClick={() => set('addresses', [...f.addresses, { label: '', address: '' }])} className="text-sm font-semibold text-matcha">+ Add address</button>
      </section>
      <button onClick={save} className="bg-matcha text-matcha-foreground rounded-full px-6 py-2.5 font-semibold">Save</button>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </div>
  )
}
