'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import ProCard from '@/components/pro-card'
import { displayName } from '@/lib/services'

const WHEN = [['now', 'Right now'], ['week', 'This week'], ['flex', 'I am flexible']] as const
const WANTS = ['Comfortable with pets', 'Reliable transportation', 'Non-smoker', 'Household tasks', 'Companionship', 'Personal care']
const BUDGET = [['', 'No limit'], ['25', 'Up to $25/hr'], ['35', 'Up to $35/hr'], ['50', 'Up to $50/hr']]

// A short quiz that ranks Pros for this family. Scores are explained so the result never feels like a black box.
export default function MatchPage() {
  const [step, setStep] = useState(0)
  const [all, setAll] = useState<ProCardData[] | null>(null)
  const [service, setService] = useState('')
  const [when, setWhen] = useState<'now' | 'week' | 'flex'>('flex')
  const [wants, setWants] = useState<string[]>([])
  const [budget, setBudget] = useState('')
  useEffect(() => { loadProCards(createClient(), { limit: 80 }).then(setAll) }, [])
  const services = useMemo(() => [...new Set((all || []).flatMap(c => c.services))].sort(), [all])

  const ranked = useMemo(() => {
    if (!all) return []
    return all
      .filter(c => (!service || c.services.includes(service)) && (!budget || !c.rate || c.rate <= Number(budget)))
      .map(c => {
        const why: string[] = []; let score = 0
        if (c.rating) { score += (c.rating.avg - 3) * 10; if (c.rating.avg >= 4.7) why.push('Top rated') }
        if (c.top) { score += 8; why.push('Top Pro') }
        if (c.badges.includes('Background checked')) { score += 6; why.push('Background checked') }
        if (c.repeatFamilies) { score += Math.min(c.repeatFamilies, 5) * 2; why.push('Families book them again') }
        if (when === 'now' && c.availableNow) { score += 15; why.push('Available now') }
        if (when === 'week' && c.slots.length) { score += 8; why.push('Open times this week') }
        const hit = wants.filter(w => c.prefs.includes(w)); score += hit.length * 6; hit.forEach(h => why.push(h))
        return { c, score, why: why.slice(0, 4) }
      })
      .sort((a, b) => b.score - a.score).slice(0, 5)
  }, [all, service, when, wants, budget])

  const Chip = ({ on, onClick, children }: any) => <button type="button" aria-pressed={on} onClick={onClick} className={`px-4 py-2.5 rounded-full border text-sm font-medium ${on ? 'bg-matcha text-matcha-foreground border-matcha' : 'bg-surface border-line hover:bg-surface-subtle'}`}>{children}</button>
  const steps = [
    <div key="s"><h2 className="text-2xl font-semibold">What do you need help with?</h2><div className="flex flex-wrap gap-2 mt-5">{services.map(s => <Chip key={s} on={service === s} onClick={() => setService(s)}>{displayName(s)}</Chip>)}{!services.length && <p className="text-sm text-muted">Loading…</p>}</div></div>,
    <div key="w"><h2 className="text-2xl font-semibold">When do you need them?</h2><div className="flex flex-wrap gap-2 mt-5">{WHEN.map(([k, l]) => <Chip key={k} on={when === k} onClick={() => setWhen(k)}>{l}</Chip>)}</div></div>,
    <div key="p"><h2 className="text-2xl font-semibold">What matters most?</h2><p className="text-sm text-muted mt-1">Pick any that apply.</p><div className="flex flex-wrap gap-2 mt-5">{WANTS.map(w => <Chip key={w} on={wants.includes(w)} onClick={() => setWants(wants.includes(w) ? wants.filter(x => x !== w) : [...wants, w])}>{w}</Chip>)}</div></div>,
    <div key="b"><h2 className="text-2xl font-semibold">What is your budget?</h2><div className="flex flex-wrap gap-2 mt-5">{BUDGET.map(([v, l]) => <Chip key={l} on={budget === v} onClick={() => setBudget(v)}>{l}</Chip>)}</div></div>,
  ]
  const done = step >= steps.length

  return (
    <div className="max-w-3xl mx-auto">
      <p className="text-xs font-semibold uppercase tracking-wide text-matcha">Match me</p>
      {!done ? (
        <div className="bg-surface border border-line rounded-3xl p-6 sm:p-8 mt-2">
          <div className="h-1.5 bg-surface-subtle rounded-full mb-6" aria-hidden><div className="h-full bg-matcha rounded-full transition-all" style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
          {steps[step]}
          <div className="flex justify-between mt-8">
            <button onClick={() => setStep(Math.max(0, step - 1))} disabled={!step} className="text-sm font-medium text-muted disabled:opacity-0">Back</button>
            <button onClick={() => setStep(step + 1)} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-6 py-2.5">{step === steps.length - 1 ? 'Show my matches' : 'Next'}</button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 mt-2">
          <div className="flex items-end justify-between gap-3"><h1 className="text-3xl font-semibold">Your matches</h1><button onClick={() => setStep(0)} className="text-sm text-matcha font-semibold">Change answers</button></div>
          {ranked.length === 0 && <p className="bg-surface border border-line rounded-2xl p-6 text-sm text-muted">No Pros fit all of that yet. Try a higher budget or a different service, or <Link href="/dashboard/search" className="underline">browse everyone</Link>.</p>}
          {ranked.map(({ c, why }, i) => (
            <div key={c.id} className="grid sm:grid-cols-[1fr_16rem] gap-4 items-start">
              <ProCard c={c} />
              <div className="bg-sage-soft rounded-3xl p-5"><p className="text-xs font-semibold uppercase tracking-wide text-matcha">{i === 0 ? 'Best match' : `Match ${i + 1}`}</p><p className="text-sm font-semibold mt-2">Why they fit</p><ul className="mt-1 space-y-1 text-sm">{why.length ? why.map(w => <li key={w}>✓ {w}</li>) : <li className="text-muted">Available on the days you can book</li>}</ul></div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
