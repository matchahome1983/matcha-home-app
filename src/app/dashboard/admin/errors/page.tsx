'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ErrorsPage() {
  const [rows, setRows] = useState<any[] | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { createClient().rpc('admin_recent_errors', { p_limit: 150 }).then(({ data, error }: any) => error ? setErr(error.message) : setRows(data || [])) }, [])
  return (
    <div className="max-w-4xl space-y-5">
      <header><h1 className="text-3xl sm:text-4xl font-semibold">Errors</h1><p className="text-muted mt-1">Problems people hit in the app, newest first. Kept for 14 days.</p></header>
      {err && <p role="alert" className="text-sm text-red-700">Could not load: {err}. Run database/v10-6.sql first.</p>}
      {rows === null && !err ? <p className="text-sm text-muted">Loading…</p> : rows && rows.length === 0 ? <p className="bg-sage-soft rounded-2xl p-6 text-sm">No errors recorded. 🎉</p>
        : <ul className="space-y-3">{(rows || []).map(r => (
          <li key={r.id} className="bg-surface border border-line rounded-2xl p-4 text-sm">
            <p className="font-medium break-words">{r.message}</p>
            <p className="text-xs text-muted mt-1">{new Date(r.created_at).toLocaleString()} · {r.url || 'unknown page'} · {r.occurrences} in 7 days</p>
            {r.stack && <details className="mt-2"><summary className="text-xs text-matcha cursor-pointer">Details for the developer</summary><pre className="text-xs whitespace-pre-wrap break-words mt-2 text-muted">{r.stack}</pre></details>}
          </li>))}</ul>}
    </div>
  )
}
