'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function WaitlistPage() {
  const sb = createClient()
  const [rows, setRows] = useState<any[] | null>(null)
  const load = () => sb.rpc('my_waitlist').then(({ data }: any) => setRows(data || []))
  useEffect(() => { load() }, [])
  return (
    <div className="max-w-xl mx-auto space-y-5">
      <header><h1 className="text-3xl sm:text-4xl font-semibold">Your waitlist</h1><p className="text-muted mt-1">We will tell you when these Pros have an opening.</p></header>
      {rows === null ? <p className="text-sm text-muted">Loading…</p> : rows.length === 0
        ? <p className="bg-surface border border-line rounded-2xl p-6 text-sm text-muted">Nothing here yet. When a Pro has no time that works, tap “Join waitlist” on their profile.</p>
        : <ul className="space-y-3">{rows.map(r => (
          <li key={r.pro_id} className="bg-surface border border-line rounded-2xl p-4 flex items-center justify-between gap-3">
            <Link href={`/dashboard/pro/${r.pro_id}`} className="font-semibold hover:underline">{r.pro_name}</Link>
            <button onClick={async () => { await sb.rpc('leave_waitlist', { p_pro: r.pro_id }); load() }} className="text-sm text-muted underline">Leave</button>
          </li>))}</ul>}
    </div>
  )
}
