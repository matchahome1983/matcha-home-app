'use client'

// "Finish setting up" checklist for Pros. Disappears once everything is done.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

type Row = { label: string; hint: string; href: string; done: boolean }

export default function ProSetupCard({ profile }: { profile: any }) {
  const [rows, setRows] = useState<Row[] | null>(null)

  useEffect(() => {
    if (!profile?.id) return
    const sb = createClient()
    ;(async () => {
      const [svc, av, ob] = await Promise.all([
        sb.from('pro_services').select('service_name, rates').eq('pro_id', profile.id),
        sb.from('availability').select('id', { count: 'exact', head: true }).eq('pro_id', profile.id),
        sb.rpc('my_onboarding'),
      ])
      const services = (svc.data || []).filter((s: any) => s.service_name)
      const priced = services.length > 0 && services.every((s: any) => Object.values(s.rates || {}).some(v => Number(v) > 0))
      const docs: any[] = (ob.data as any[]) || []
      const need = docs.length ? docs : []
      const uploaded = need.length > 0 && need.every(d => d.status !== 'missing')
      const verified = need.length > 0 && need.every(d => d.verified)
      setRows([
        { label: 'Choose your services', hint: 'Tell families what you offer.', href: '/dashboard/profile', done: services.length > 0 },
        { label: 'Set your prices', hint: 'Families see an estimate before they book.', href: '/dashboard/profile', done: priced },
        { label: 'Add your weekly hours', hint: 'Families can only book inside these hours.', href: '/dashboard/availability', done: (av.count || 0) > 0 },
        { label: 'Add a photo and a short bio', hint: 'Profiles with both get booked more.', href: '/dashboard/profile', done: !!profile.avatar_url && !!(profile.bio && String(profile.bio).trim().length >= 20) },
        { label: 'Upload your ID and background check', hint: 'Our team reviews them. This is what lets families see you.', href: '/dashboard/pro/onboarding', done: uploaded },
        { label: 'Get approved', hint: 'You appear to families once we verify your documents.', href: '/dashboard/pro/onboarding', done: verified },
      ])
    })()
  }, [profile?.id, profile?.avatar_url, profile?.bio])

  if (!rows || rows.every(r => r.done)) return null
  const done = rows.filter(r => r.done).length
  const nextIdx = rows.findIndex(r => !r.done)

  return (
    <section aria-labelledby="setup-h" className="bg-surface border border-line rounded-2xl p-5">
      <div className="flex items-center justify-between gap-3 mb-1">
        <h2 id="setup-h" className="font-semibold">Finish setting up</h2>
        <span className="text-sm text-muted tabular-nums">{done} of {rows.length}</span>
      </div>
      <div className="h-1.5 rounded-full bg-line mb-4" role="progressbar" aria-valuemin={0} aria-valuemax={rows.length} aria-valuenow={done} aria-label="Setup progress">
        <div className="h-1.5 rounded-full bg-matcha" style={{ width: `${(done / rows.length) * 100}%` }} />
      </div>
      <ul className="space-y-1">
        {rows.map((r, i) => (
          <li key={r.label}>
            <Link href={r.href} className={`flex items-start gap-3 rounded-xl px-2 py-2 hover:bg-sage-soft ${i === nextIdx ? 'bg-sage-soft' : ''}`}>
              <span aria-hidden className={`mt-0.5 h-5 w-5 shrink-0 rounded-full border-2 flex items-center justify-center text-[11px] ${r.done ? 'bg-matcha border-matcha text-matcha-foreground' : 'border-line'}`}>{r.done ? '✓' : ''}</span>
              <span className="min-w-0">
                <span className={`block text-sm ${r.done ? 'text-muted line-through' : 'font-medium'}`}>{r.label}<span className="sr-only">{r.done ? ' (done)' : ' (to do)'}</span></span>
                {!r.done && <span className="block text-xs text-muted">{r.hint}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
