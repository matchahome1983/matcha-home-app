'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getPeople } from '@/lib/people'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

const STATUS: Record<string, string> = {
  pending: 'bg-amber-100 text-amber-800', confirmed: 'bg-green-100 text-green-800', completed: 'bg-sage-soft text-matcha',
  cancelled: 'bg-red-100 text-red-800', declined: 'bg-red-100 text-red-800', expired: 'bg-surface-subtle text-muted',
}
const LATE = ['late', 'very_late', 'pro_late']

function rebookSlot(startMs: number) { let t = startMs; const min = Date.now() + 86400000; while (t < min) t += 7 * 86400000; return t }

export default function BookingsPage() {
  const router = useRouter()
  const [rows, setRows] = useState<any[] | null>(null)
  const [uid, setUid] = useState('')
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming')

  useEffect(() => {
    const supabase = createClient()
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setUid(user.id)
      const { data } = await supabase.from('bookings').select('*').or(`client_id.eq.${user.id},pro_id.eq.${user.id}`).order('start_time', { ascending: false }).limit(100)
      const ids = [...new Set((data || []).map((b: any) => (b.client_id === user.id ? b.pro_id : b.client_id)))]
      const by = await getPeople(supabase, ids as string[])
      setRows((data || []).map((b: any) => ({ ...b, other: by[b.client_id === user.id ? b.pro_id : b.client_id] })))
    })()
  }, [router])

  const now = Date.now()
  const isUpcoming = (b: any) => ['pending', 'confirmed'].includes(b.status) && Date.parse(b.start_time) > now - 6 * 3600000
  const list = (rows || []).filter(b => (tab === 'upcoming' ? isUpcoming(b) : !isUpcoming(b)))
  const today = ymdInTz(now)
  const counts = { upcoming: (rows || []).filter(isUpcoming).length, past: (rows || []).filter(b => !isUpcoming(b)).length }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-3xl sm:text-4xl font-semibold">Bookings</h1>
        <Link href="/dashboard/ledger" className="text-sm font-semibold text-matcha pb-1">History and CSV</Link>
      </div>
      <div role="tablist" className="flex gap-2 mt-5 mb-5">
        {(['upcoming', 'past'] as const).map(t => <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`px-5 py-2 rounded-full text-sm font-semibold capitalize ${tab === t ? 'bg-matcha text-matcha-foreground' : 'bg-surface-subtle text-ink'}`}>{t}{rows ? ` (${counts[t]})` : ''}</button>)}
      </div>
      {rows === null ? <div className="space-y-3"><div className="skeleton h-24" /><div className="skeleton h-24" /></div>
        : list.length === 0 ? (
          <div className="text-center py-16 bg-surface border border-line rounded-3xl">
            <p className="font-semibold">{tab === 'upcoming' ? 'No upcoming bookings' : 'No past bookings yet'}</p>
            {tab === 'upcoming' && <Link href="/dashboard/search" className="inline-block mt-4 bg-matcha text-matcha-foreground font-semibold px-5 py-2.5 rounded-full">Find a Pro</Link>}
          </div>
        ) : (
          <div className="space-y-3">
            {list.map(b => {
              const s = Date.parse(b.start_time); const mine = b.client_id === uid
              const late = b.status === 'cancelled' && LATE.includes(b.cancel_tier)
              return (
                <div key={b.id} className="bg-surface border border-line rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:shadow-md transition-shadow">
                  <Link href={`/dashboard/bookings/${b.id}`} className="flex-1 min-w-0">
                    <p className="font-semibold truncate">{b.other?.full_name || (mine ? 'Pro' : 'Client')}</p>
                    <p className="text-sm text-muted">{dayLabel(ymdInTz(s), today)} · {formatTimeMs(s)}{b.end_time ? `–${formatTimeMs(Date.parse(b.end_time))}` : ''}</p>
                  </Link>
                  <div className="flex flex-wrap gap-2">
                    <span className={`text-xs font-semibold px-2.5 py-1 rounded-full w-fit capitalize ${STATUS[b.status] || 'bg-surface-subtle text-muted'}`}>{b.status.replace('_', ' ')}</span>
                    {late && <span className="text-xs font-semibold px-2.5 py-1 rounded-full w-fit bg-amber-100 text-amber-800">Late cancel</span>}
                  </div>
                  <div className="flex gap-4 text-sm font-semibold text-matcha">
                    <Link href={`/dashboard/bookings/${b.id}`}>Details</Link>
                    {b.other?.id && <Link href={`/dashboard/messages?with=${b.other.id}`}>Message</Link>}
                    {mine && !isUpcoming(b) && <Link href={`/dashboard/pro/${b.pro_id}?duration=${b.end_time ? Math.max(1, Math.round((Date.parse(b.end_time) - s) / 3600000)) : 2}&slot=${rebookSlot(s)}`}>Rebook</Link>}
                  </div>
                </div>
              )
            })}
          </div>
        )}
    </div>
  )
}
