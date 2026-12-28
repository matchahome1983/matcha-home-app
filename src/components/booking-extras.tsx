'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
/** Lets a family pick extra services and the Pro's add-ons for a booking, then saves them with save_booking_extras. */
export default function BookingExtras({ bookingId, proId, services }: { bookingId: string; proId: string; services: string[] }) {
  const supabase = createClient()
  const [addons, setAddons] = useState<any[]>([]); const [qty, setQty] = useState<Record<string, number>>({}); const [svc, setSvc] = useState<string[]>([]); const [msg, setMsg] = useState('')
  useEffect(() => { supabase.from('pro_addons').select('id,label,price_cents').eq('pro_id', proId).eq('active', true).then(({ data }) => setAddons(data || [])) }, [proId]) // eslint-disable-line
  if (!addons.length && services.length < 2) return null
  async function save() {
    const list = Object.entries(qty).filter(([, q]) => q > 0).map(([id, q]) => ({ id, qty: q }))
    const { data, error } = await supabase.rpc('save_booking_extras', { p_booking: bookingId, p_services: svc, p_addons: list })
    setMsg(error || data !== 'ok' ? 'Could not save.' : 'Saved.')
  }
  const extra = Object.entries(qty).reduce((s, [id, q]) => s + q * (addons.find((a) => a.id === id)?.price_cents || 0), 0)
  return (
    <section className="bg-surface border border-line rounded-2xl p-5 my-4 space-y-3">
      <h2 className="font-semibold">Add to this visit</h2>
      {services.length > 1 && <div className="flex flex-wrap gap-2">{services.map((s) => <label key={s} className="border border-line rounded-full px-3 py-1.5 text-sm"><input type="checkbox" className="mr-1.5" checked={svc.includes(s)} onChange={(e) => setSvc(e.target.checked ? [...svc, s] : svc.filter((x) => x !== s))} />{s}</label>)}</div>}
      {addons.map((a) => (
        <div key={a.id} className="flex items-center justify-between text-sm"><span>{a.label} · ${(a.price_cents / 100).toFixed(2)}</span>
          <input type="number" min={0} max={10} value={qty[a.id] || 0} onChange={(e) => setQty({ ...qty, [a.id]: +e.target.value })} className="w-16 border border-line rounded-lg px-2 py-1 bg-surface" aria-label={`Quantity of ${a.label}`} /></div>))}
      {extra > 0 && <p className="text-sm text-muted">Extras total: ${(extra / 100).toFixed(2)}</p>}
      <button onClick={save} className="border border-matcha text-matcha-strong rounded-full px-5 py-2 text-sm font-semibold">Save</button>{msg && <span className="text-sm ml-3" role="status">{msg}</span>}
    </section>
  )
}
