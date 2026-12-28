'use client'

import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import { displayName } from '@/lib/services'
import { setCompare } from '@/lib/compare'

function Inner() {
  const ids = (useSearchParams().get('ids') || '').split(',').filter(Boolean).slice(0, 3)
  const [rows, setRows] = useState<ProCardData[] | null>(null)
  useEffect(() => { loadProCards(createClient(), { ids }).then(r => setRows(ids.map(i => r.find(x => x.id === i)).filter(Boolean) as ProCardData[])) }, [ids.join(',')])
  if (!rows) return <p className="text-sm text-muted">Loading…</p>
  if (rows.length < 2) return <div className="max-w-md mx-auto text-center space-y-3"><p>Pick at least two Pros to compare. Tick “Compare” on any Pro card.</p><Link href="/dashboard/search" className="text-matcha font-semibold underline">Find Pros</Link></div>

  const lines: [string, (c: ProCardData) => React.ReactNode][] = [
    ['Rating', c => c.rating ? `${c.rating.avg.toFixed(1)} ★ (${c.rating.count})` : 'New'],
    ['Price', c => c.rate ? `$${c.rate}/hr` : 'Ask'],
    ['Services', c => c.services.map(displayName).join(', ') || '—'],
    ['Experience', c => c.years ? `${c.years}+ years` : '—'],
    ['Finished visits', c => c.visits || '—'],
    ['Families who rebooked', c => c.repeatFamilies || '—'],
    ['Checks', c => c.badges.length ? c.badges.map(b => `✓ ${b}`).join(', ') : '—'],
    ['Good to have', c => c.prefs.slice(0, 4).join(', ') || '—'],
    ['Weekly hours', c => c.hours || '—'],
    ['Next opening', c => c.slots.length ? new Date(c.slots[0]).toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' }) : 'See calendar'],
  ]
  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between"><h1 className="text-3xl font-semibold">Compare Pros</h1><button onClick={() => { setCompare([]); history.back() }} className="text-sm text-muted underline">Clear</button></div>
      <div className="overflow-x-auto -mx-4 px-4">
        <table className="w-full min-w-[34rem] bg-surface border border-line rounded-3xl overflow-hidden text-sm">
          <thead><tr><th className="p-4 w-36" />{rows.map(c => <th key={c.id} className="p-4 text-left align-top"><Link href={`/dashboard/pro/${c.id}`} className="font-semibold text-base hover:underline">{c.name}</Link>{c.top && <span className="block text-[11px] font-semibold text-amber-800">★ Top Pro</span>}</th>)}</tr></thead>
          <tbody>
            {lines.map(([l, f]) => <tr key={l} className="border-t border-line"><th scope="row" className="p-4 text-left font-medium text-muted align-top">{l}</th>{rows.map(c => <td key={c.id} className="p-4 align-top">{f(c)}</td>)}</tr>)}
            <tr className="border-t border-line"><td />{rows.map(c => <td key={c.id} className="p-4"><Link href={`/dashboard/pro/${c.id}`} className="inline-block bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2">View and book</Link></td>)}</tr>
          </tbody>
        </table>
      </div>
    </div>
  )
}
export default function ComparePage() { return <Suspense><Inner /></Suspense> }
