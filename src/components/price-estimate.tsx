'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { instantFee } from '@/lib/plans'
import { usePlan } from '@/lib/use-plan'

export default function PriceEstimate({ proId }: { proId: string }) {
  const [options, setOptions] = useState<{ label: string; field: string; rate: number }[]>([])
  const { plus } = usePlan()
  const fee = instantFee(plus)
  const [pick, setPick] = useState(0)
  const [qty, setQty] = useState(1)
  useEffect(() => {
    createClient().from('pro_services').select('service_name, rates').eq('pro_id', proId).then(({ data }: any) =>
      setOptions((data || []).flatMap((s: any) => Object.entries(s.rates || {})
        .filter(([, r]) => Number(r) > 0)
        .map(([field, r]) => ({ label: `${s.service_name}: ${field}`, field, rate: Number(r) })))))
  }, [proId])
  const o = options[pick]
  if (!o) return null
  const unit = o.field === 'Per hour' ? 'Hours' : o.field === 'Per bin' ? 'Bins' : o.field === 'Per night' ? 'Nights' : 'Quantity'
  const total = o.rate * qty
  const box = 'block w-full mt-1 rounded-xl border border-line bg-surface p-2 text-sm text-ink'
  return (
    <div className="bg-surface border border-line rounded-2xl p-5 my-4">
      <h3 className="font-semibold">Estimate a price</h3>
      <label className="block text-xs text-muted mt-2">Service
        <select className={box} value={pick} onChange={e => setPick(Number(e.target.value))}>
          {options.map((x, i) => <option key={x.label} value={i}>{x.label} (${x.rate})</option>)}
        </select>
      </label>
      <label className="block text-xs text-muted mt-2">{unit}
        <input type="number" min="1" className={box} value={qty} onChange={e => setQty(Math.max(1, Number(e.target.value)))} />
      </label>
      <p className="mt-3 font-semibold">${total.toFixed(2)}</p>
      <p className="text-xs text-muted">With Instant Book ({fee}% fee): ${(total * (1 + fee / 100)).toFixed(2)}. Estimate only; confirm the final price with your Pro.</p>
    </div>
  )
}
