'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import { Sparkles } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { SPOTLIGHT_OPTIONS } from '@/lib/plans'

function Inner() {
  const paid = useSearchParams().get('paid') === '1'
  const [until, setUntil] = useState<string | null>(null)
  const [busy, setBusy] = useState(0)
  const [err, setErr] = useState('')
  useEffect(() => {
    const sb = createClient()
    sb.from('spotlights').select('ends_at').gt('ends_at', new Date().toISOString()).order('ends_at', { ascending: false }).limit(1)
      .then(({ data }) => setUntil(data?.[0]?.ends_at ?? null))
  }, [paid])

  async function buy(days: number) {
    setBusy(days); setErr('')
    const r = await fetch('/api/stripe/spotlight', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ days }) })
    const j = await r.json().catch(() => ({}))
    if (j.url) window.location.href = j.url
    else { setErr(j.error || 'Something went wrong.'); setBusy(0) }
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-sage-soft text-matcha px-3 py-1 rounded-full"><Sparkles className="h-3.5 w-3.5" /> Spotlight</span>
        <h1 className="text-3xl sm:text-4xl font-semibold mt-3">Be the first Pro families see</h1>
        <p className="text-muted mt-2">Your card appears at the top of search and the family home page, marked Sponsored. It does not change your reviews or ranking in normal results, and families can still see your full record.</p>
      </header>
      {paid && <p role="status" className="bg-green-50 text-green-800 rounded-2xl px-4 py-3 text-sm">Thank you. Your Spotlight is being switched on and should show within a minute.</p>}
      {until && <p className="bg-sage-soft rounded-2xl px-4 py-3 text-sm">Your Spotlight is live until <strong>{new Date(until).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}</strong>. Buying more adds days after that.</p>}
      {err && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-xl px-3 py-2">{err}</p>}
      <div className="grid sm:grid-cols-2 gap-4">
        {SPOTLIGHT_OPTIONS.map(o => (
          <div key={o.days} className="bg-surface border border-line rounded-3xl p-6">
            <p className="font-semibold">{o.label}</p>
            <p className="text-3xl font-semibold mt-1">${(o.cents / 100).toFixed(0)}</p>
            <p className="text-sm text-muted mt-1">${(o.cents / 100 / o.days).toFixed(2)} per day</p>
            <button disabled={!!busy} onClick={() => buy(o.days)} className="mt-4 w-full bg-matcha text-matcha-foreground font-semibold rounded-full py-3 disabled:opacity-60">{busy === o.days ? 'Opening checkout…' : 'Get Spotlight'}</button>
          </div>
        ))}
      </div>
      <ul className="text-sm text-muted list-disc pl-5 space-y-1">
        <li>One-time payment through Stripe. No renewal.</li>
        <li>Only cleared Pros can be featured. Pros rated under 4 stars are paused from Spotlight.</li>
        <li>Fees are separate from the money families pay you for care.</li>
      </ul>
    </div>
  )
}
export default function SpotlightPage() { return <Suspense><Inner /></Suspense> }
