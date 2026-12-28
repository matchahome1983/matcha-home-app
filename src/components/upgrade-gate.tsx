'use client'

import Link from 'next/link'
import { PLUS_PRICE_MONTHLY } from '@/lib/plans'

// Shown where a Plus feature is locked. Explains the value, then one clear button.
export default function UpgradeGate({ title, why, perks }: { title: string; why: string; perks?: string[] }) {
  return (
    <div className="max-w-xl mx-auto text-center bg-surface border border-line rounded-3xl p-8 sm:p-10 shadow-sm">
      <span className="inline-flex text-xs font-semibold bg-sage-soft text-matcha px-3 py-1 rounded-full">Matcha Home Plus</span>
      <h1 className="text-2xl sm:text-3xl font-semibold mt-4">{title}</h1>
      <p className="text-muted mt-2">{why}</p>
      {perks && <ul className="text-left mt-6 space-y-2 max-w-sm mx-auto">{perks.map(p => <li key={p} className="flex gap-2 text-sm"><span aria-hidden className="text-matcha">✓</span>{p}</li>)}</ul>}
      <Link href="/dashboard/plus" className="inline-block mt-7 bg-matcha text-matcha-foreground font-semibold px-6 py-3 rounded-full hover:bg-matcha-strong">See Plus, from ${PLUS_PRICE_MONTHLY}/month</Link>
    </div>
  )
}
