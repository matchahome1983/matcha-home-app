'use client'
import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { ServiceIcon, slugFromLabel } from '@/components/service-icon'

type Row = { id: string; start_time: string; end_time: string | null; status: string; my_role: 'family' | 'pro'; other_name: string; service: string; amount: number | null; cancel_tier: string | null }
const money = (n: number | null) => (n == null ? '-' : n.toLocaleString('en-US', { style: 'currency', currency: 'USD' }))

export default function LedgerPage() {
  const supabase = createClient()
  const [rows, setRows] = useState<Row[]>([])
  const [loading, setLoading] = useState(true)
  const [year, setYear] = useState(new Date().getFullYear())
  const [status, setStatus] = useState('all')

  useEffect(() => {
    setLoading(true)
    supabase.rpc('my_ledger', { p_from: `${year}-01-01`, p_to: `${year}-12-31` }).then(({ data }) => { setRows((data as Row[]) || []); setLoading(false) })
  }, [year]) // eslint-disable-line

  const shown = useMemo(() => rows.filter((r) => status === 'all' || r.status === status), [rows, status])
  const done = rows.filter((r) => r.status === 'completed')
  const total = done.reduce((s, r) => s + (r.amount || 0), 0)
  const isPro = rows[0]?.my_role === 'pro'

  function csv() {
    const head = ['Date', 'Person', 'Service', 'Status', 'Amount']
    const lines = shown.map((r) => [new Date(r.start_time).toLocaleDateString('en-US'), r.other_name, r.service, r.status, r.amount ?? ''].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','))
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }))
    a.download = `matcha-home-ledger-${year}.csv`; a.click()
  }

  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-semibold">{isPro ? 'Jobs and earnings' : 'Booking history'}</h1>
      <p className="text-sm text-muted mt-1">A record of your bookings. Matcha Home does not process payments; amounts are the booked totals.</p>
      <div className="grid grid-cols-3 gap-3 my-4">
        <div className="bg-surface border border-line rounded-xl p-3"><div className="text-xs text-muted">Completed</div><div className="text-xl font-semibold">{done.length}</div></div>
        <div className="bg-surface border border-line rounded-xl p-3"><div className="text-xs text-muted">{isPro ? 'Booked earnings' : 'Booked spending'}</div><div className="text-xl font-semibold">{money(total)}</div></div>
        <div className="bg-surface border border-line rounded-xl p-3"><div className="text-xs text-muted">Late cancels</div><div className="text-xl font-semibold">{rows.filter((r) => r.cancel_tier && ['late', 'very_late', 'pro_late'].includes(r.cancel_tier)).length}</div></div>
      </div>
      <div className="flex flex-wrap gap-2 items-center mb-3">
        <select value={year} onChange={(e) => setYear(+e.target.value)} className="border border-line rounded-lg px-2 py-1 bg-surface text-sm" aria-label="Year">
          {[0, 1, 2].map((i) => { const y = new Date().getFullYear() - i; return <option key={y} value={y}>{y}</option> })}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="border border-line rounded-lg px-2 py-1 bg-surface text-sm" aria-label="Status">
          {['all', 'completed', 'confirmed', 'pending', 'cancelled'].map((s) => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>)}
        </select>
        <button onClick={csv} disabled={!shown.length} className="ml-auto border border-matcha text-matcha-strong rounded-full px-4 py-1.5 text-sm font-medium disabled:opacity-40">Download CSV</button>
      </div>
      {loading && <p className="text-muted">Loading…</p>}
      {!loading && !shown.length && <p className="text-muted">Nothing here yet.</p>}
      <ul className="space-y-2">
        {shown.map((r) => (
          <li key={r.id}>
            <Link href={`/dashboard/bookings/${r.id}`} className="flex items-center gap-3 bg-surface border border-line rounded-xl p-3 hover:bg-surface-subtle">
              <span className="grid place-items-center w-10 h-10 rounded-xl bg-sage-soft text-matcha-strong shrink-0"><ServiceIcon slug={slugFromLabel(r.service) || r.service} /></span>
              <span className="flex-1 min-w-0">
                <span className="block font-medium truncate">{r.service || 'Booking'} with {r.other_name}</span>
                <span className="block text-sm text-muted">{new Date(r.start_time).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · {r.status}{r.cancel_tier && r.cancel_tier !== 'free' ? ` · ${r.cancel_tier.replace('_', ' ')}` : ''}</span>
              </span>
              <span className="font-semibold">{money(r.amount)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
