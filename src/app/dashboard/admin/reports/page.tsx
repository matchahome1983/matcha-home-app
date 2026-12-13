'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const CATS: Record<string, string> = { safety: 'Safety concern', behavior: 'Inappropriate behavior', no_show: 'No-show or late', fake_profile: 'Fake profile', other: 'Other' }
const STATUSES = ['open', 'reviewing', 'resolved', 'dismissed']

export default function AdminReportsPage() {
  const supabase = createClient()
  const router = useRouter()
  const [rows, setRows] = useState<any[] | null>(null)
  const [stats, setStats] = useState<any>(null)
  const [filter, setFilter] = useState('open')
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }
    const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single()
    if (me?.role !== 'admin') { router.push('/dashboard'); return }
    const [r, o] = await Promise.all([supabase.rpc('admin_list_reports'), supabase.rpc('admin_overview')])
    if (r.error) setErr('Run matcha3e-v35.sql in Supabase first.')
    setRows(r.data || []); setStats(o.data || null)
  }, [])
  useEffect(() => { load() }, [load])

  async function setStatus(id: string, status: string) {
    const note = status === 'resolved' || status === 'dismissed' ? prompt('Add a short note (optional)') || '' : ''
    await supabase.rpc('admin_update_report', { p_id: id, p_status: status, p_note: note })
    load()
  }
  const list = (rows || []).filter(r => filter === 'all' || r.status === filter)
  const stat = (label: string, v: any) => <div className="bg-surface border border-line rounded-2xl p-4"><p className="text-2xl font-semibold">{v ?? '–'}</p><p className="text-xs text-muted">{label}</p></div>

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-5"><h1 className="text-3xl font-semibold">Reports</h1><Link href="/dashboard/admin/users" className="text-sm font-semibold text-matcha">Users →</Link></div>
      {stats && <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">{stat('Families', stats.families)}{stat('Pros', stats.pros)}{stat('Bookings (7 days)', stats.bookings_7d)}{stat('Open reports', stats.open_reports)}</div>}
      <div className="flex gap-2 mb-4 filter-scroll">{['open', 'reviewing', 'resolved', 'dismissed', 'all'].map(f => <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={`px-4 py-2 rounded-full text-sm font-semibold capitalize ${filter === f ? 'bg-matcha text-matcha-foreground' : 'bg-surface-subtle'}`}>{f}</button>)}</div>
      {err && <p role="alert" className="text-sm text-red-700 mb-3">{err}</p>}
      {rows === null ? <div className="skeleton h-32" /> : list.length === 0 ? <p className="text-center text-muted bg-surface border border-line rounded-2xl p-10">Nothing here.</p> : (
        <div className="space-y-3">{list.map(r => (
          <article key={r.id} className="bg-surface border border-line rounded-2xl p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-semibold">{CATS[r.category] || r.category}</p>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-subtle capitalize">{r.status}</span>
            </div>
            <p className="text-sm text-muted mt-1">From {r.reporter_name || 'unknown'} about {r.reported_name || 'unknown'} · {new Date(r.created_at).toLocaleString()}</p>
            {r.details && <p className="mt-3 whitespace-pre-wrap">{r.details}</p>}
            {r.admin_note && <p className="mt-2 text-sm"><span className="font-semibold">Note:</span> {r.admin_note}</p>}
            <div className="flex flex-wrap gap-2 mt-4">
              {STATUSES.filter(s => s !== r.status).map(s => <button key={s} onClick={() => setStatus(r.id, s)} className="border border-line px-3 py-1.5 rounded-full text-sm font-semibold capitalize">Mark {s}</button>)}
              {r.booking_id && <Link href={`/dashboard/bookings/${r.booking_id}`} className="px-3 py-1.5 text-sm font-semibold text-matcha">View booking</Link>}
            </div>
          </article>))}</div>
      )}
    </div>
  )
}
