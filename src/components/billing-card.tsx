'use client'
// Replaces PlanCard in components/settings-cards.tsx (or render it instead of PlanCard on the Settings page).
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PLUS_PRICE_MONTHLY, PLUS_PRICE_YEARLY, PLAN_FEATURES } from '@/lib/plans'

type Sub = { status: string; billing_interval: string | null; current_period_end: string | null; cancel_at_period_end: boolean; trial_end: string | null }

export default function BillingCard() {
  const [sub, setSub] = useState<Sub | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')

  useEffect(() => {
    const supabase = createClient()
    supabase.from('subscriptions').select('status, billing_interval, current_period_end, cancel_at_period_end, trial_end')
      .in('status', ['active', 'trialing', 'past_due']).order('updated_at', { ascending: false }).limit(1)
      .then(({ data }) => { setSub((data?.[0] as Sub) ?? null); setLoaded(true) })
  }, [])

  async function go(path: string, body?: object, tag = path) {
    setBusy(tag); setMsg('')
    try {
      const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })
      const j = await r.json()
      if (j.url) { window.location.href = j.url; return }
      setMsg(j.error || 'Something went wrong.')
    } catch { setMsg('Could not connect. Please try again.') }
    setBusy('')
  }
  const date = (s: string | null) => (s ? new Date(s).toLocaleDateString() : '')
  const card = 'bg-surface border border-line rounded-3xl p-5'
  const btn = 'bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2.5 text-sm disabled:opacity-50'
  const ghost = 'bg-surface border border-line font-semibold rounded-full px-5 py-2.5 text-sm disabled:opacity-50'

  if (!loaded) return <div className={card}><p className="text-sm text-muted">Loading your plan…</p></div>

  if (sub) {
    return (
      <div className={card}>
        <h2 className="font-semibold text-lg mb-1">Your plan: Plus{sub.status === 'trialing' ? ' (free trial)' : ''}</h2>
        {sub.status === 'past_due' && <p className="text-sm text-red-600 mb-2">Your last payment did not go through. Please update your card.</p>}
        <p className="text-sm text-muted mb-3">
          {sub.status === 'trialing' ? `Your trial ends ${date(sub.trial_end)}, then it renews ${sub.billing_interval === 'year' ? 'yearly' : 'monthly'}.`
            : sub.cancel_at_period_end ? `Cancelled. You keep Plus until ${date(sub.current_period_end)}.`
            : `Renews ${sub.billing_interval === 'year' ? 'yearly' : 'monthly'} on ${date(sub.current_period_end)}.`}
        </p>
        <ul className="text-sm mb-4 space-y-1">{PLAN_FEATURES.plus.map((f) => <li key={f}>✓ <span className="text-muted">{f}</span></li>)}</ul>
        <button type="button" className={ghost} disabled={!!busy} onClick={() => go('/api/stripe/portal')}>
          {busy ? 'Opening…' : 'Manage billing or cancel'}
        </button>
        {msg && <p className="text-sm text-red-600 mt-2" role="alert">{msg}</p>}
      </div>
    )
  }

  return (
    <div className={card}>
      <h2 className="font-semibold text-lg mb-1">Get Plus</h2>
      <ul className="text-sm mb-3 space-y-1">{PLAN_FEATURES.plus.map((f) => <li key={f}>✓ <span className="text-muted">{f}</span></li>)}</ul>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} disabled={!!busy} onClick={() => go('/api/stripe/checkout', { interval: 'month' }, 'm')}>
          {busy === 'm' ? 'Opening…' : `$${PLUS_PRICE_MONTHLY} per month`}
        </button>
        <button type="button" className={ghost} disabled={!!busy} onClick={() => go('/api/stripe/checkout', { interval: 'year' }, 'y')}>
          {busy === 'y' ? 'Opening…' : `$${PLUS_PRICE_YEARLY} per year`}
        </button>
      </div>
      <p className="text-xs text-muted mt-3">Renews automatically until you cancel. Cancel any time in Settings. Pros are independent and set their own rates; Plus is a fee to Matcha Home only.</p>
      {msg && <p className="text-sm text-red-600 mt-2" role="alert">{msg}</p>}
    </div>
  )
}
