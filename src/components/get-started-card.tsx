'use client'

// A short, friendly checklist for new families. Disappears once everything is done or the family hides it.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function GetStartedCard({ profile }: { profile: any }) {
  const [hidden, setHidden] = useState(true)
  const [booked, setBooked] = useState<boolean | null>(null)
  const [famDone, setFamDone] = useState(false)
  useEffect(() => {
    try { setHidden(localStorage.getItem('mh_getstarted_hidden') === '1') } catch { setHidden(false) }
    if (!profile?.id) return
    createClient().from('family_profiles').select('emergency_name').maybeSingle().then(({ data }) => setFamDone(!!data?.emergency_name))
    createClient().from('bookings').select('id', { head: true, count: 'exact' }).eq('client_id', profile.id).then(({ count }) => setBooked((count || 0) > 0))
  }, [profile?.id])
  if (!profile || hidden || booked === null) return null

  const steps = [
    { done: !!(profile.phone && profile.address), label: 'Add your phone and address', note: 'So Pros know where they are going', href: '/dashboard/profile' },
    { done: famDone, label: 'Fill in your family profile', note: 'Kids, pets, allergies and house notes', href: '/dashboard/family-profile' },
    { done: booked, label: 'Book your first visit', note: 'Search by service, date and time', href: '/dashboard/search' },
  ]
  const left = steps.filter(s => !s.done).length
  if (!left) return null
  return (
    <section aria-label="Get started" className="max-w-5xl mx-auto w-full bg-surface border border-line rounded-3xl p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div><h2 className="font-semibold text-lg">Get started</h2><p className="text-sm text-muted">{left} {left === 1 ? 'step' : 'steps'} left</p></div>
        <button onClick={() => { try { localStorage.setItem('mh_getstarted_hidden', '1') } catch {} setHidden(true) }} className="text-sm text-muted hover:text-ink">Hide</button>
      </div>
      <ul className="mt-3 space-y-2">
        {steps.map(s => (
          <li key={s.label}>
            <Link href={s.href} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-surface-subtle">
              <span className={`h-6 w-6 rounded-full border flex items-center justify-center shrink-0 ${s.done ? 'bg-matcha border-matcha text-matcha-foreground' : 'border-line'}`}>{s.done && <Check className="h-3.5 w-3.5" />}</span>
              <span className="min-w-0"><span className={`block text-sm font-medium ${s.done ? 'line-through text-muted' : ''}`}>{s.label}</span><span className="block text-xs text-muted">{s.note}</span></span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
