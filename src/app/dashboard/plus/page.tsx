'use client'

import Link from 'next/link'
import { Check, X } from 'lucide-react'
import { usePlan } from '@/lib/use-plan'
import BillingCard from '@/components/billing-card'
import { PLUS_PRICE_MONTHLY, PLUS_PRICE_YEARLY, INSTANT_FEE_LITE, INSTANT_FEE_PLUS } from '@/lib/plans'

const ROWS: [string, boolean | string, boolean | string][] = [
  ['Search and book verified Pros', true, true],
  ['Reviews, rebook and visit updates', true, true],
  ['Safety check-in and SOS', true, true],
  ['Message Pros you have booked', true, true],
  ['Message any Pro before booking', false, true],
  ['Your Circle (save favorite Pros)', false, true],
  ['Neighbor Circles', false, true],
  ['Instant Book fee', `${INSTANT_FEE_LITE}%`, `${INSTANT_FEE_PLUS}%`],
  ['Calendar sync and receipts', false, true],
  ['Partner offers and ads', 'Shown', 'None'],
  ['Priority support', false, true],
]
const Cell = ({ v }: { v: boolean | string }) => typeof v === 'string' ? <span className="text-sm font-medium">{v}</span> : v ? <Check className="h-5 w-5 text-matcha mx-auto" aria-label="Included" /> : <X className="h-4 w-4 text-muted mx-auto" aria-label="Not included" />

export default function PlusPage() {
  const plan = usePlan()
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <header className="text-center">
        <span className="inline-flex text-xs font-semibold bg-sage-soft text-matcha px-3 py-1 rounded-full">Matcha Home Plus</span>
        <h1 className="text-3xl sm:text-4xl font-semibold mt-3">Your trusted village, on tap</h1>
        <p className="text-muted mt-2 max-w-xl mx-auto">Keep your favorite Pros close, share trusted names with neighbors, and skip the ads. ${PLUS_PRICE_MONTHLY}/month or ${PLUS_PRICE_YEARLY}/year. Cancel any time.</p>
      </header>
      <div className="bg-surface border border-line rounded-3xl overflow-hidden">
        <table className="w-full text-left">
          <caption className="sr-only">Lite compared with Plus</caption>
          <thead><tr className="bg-surface-subtle text-sm"><th className="p-4 font-semibold">What you get</th><th className="p-4 text-center w-24">Lite</th><th className="p-4 text-center w-24 text-matcha">Plus</th></tr></thead>
          <tbody>{ROWS.map(([l, a, b]) => <tr key={l} className="border-t border-line"><td className="p-4 text-sm">{l}</td><td className="p-4 text-center"><Cell v={a} /></td><td className="p-4 text-center bg-sage-soft/40"><Cell v={b} /></td></tr>)}</tbody>
        </table>
      </div>
      {plan.role === 'pro'
        ? <p className="text-center text-sm text-muted">Plus is for families. Want more visibility instead? <Link href="/dashboard/spotlight" className="text-matcha font-semibold underline">Try Spotlight</Link>.</p>
        : plan.plus ? <p className="text-center font-medium">You are on Plus. Thank you.</p> : null}
      {plan.role !== 'pro' && <BillingCard />}
    </div>
  )
}
