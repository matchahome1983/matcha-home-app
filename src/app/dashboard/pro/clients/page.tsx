'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

type Row = { client_id: string; name: string; avatar_url: string | null; completed: number; upcoming: number; last_visit: string | null; no_shows: number; note: string | null; tags: string[]; trusted: boolean; blocked: boolean }
const TAGS = ['Pets', 'Newborn', 'Allergies', 'Gate code', 'Prefers text', 'Cash tips', 'Great fit']

export default function ClientsPage() {
  const { confirm } = useToast()
  const sb = createClient()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [open, setOpen] = useState<string | null>(null)
  const [msg, setMsg] = useState('')
  const [q, setQ] = useState('')
  const load = () => sb.rpc('pro_clients').then(({ data }: any) => setRows(data || []))
  useEffect(() => { load() }, [])

  async function save(r: Row, patch: Partial<Row>) {
    const { data: { user } } = await sb.auth.getUser(); if (!user) return
    const next = { ...r, ...patch }
    const { error } = await sb.from('client_notes').upsert({ pro_id: user.id, client_id: r.client_id, note: next.note || null, tags: next.tags, trusted: next.trusted, blocked: next.blocked, updated_at: new Date().toISOString() })
    setMsg(error ? 'Could not save.' : 'Saved.')
    if (!error) setRows(rows!.map(x => x.client_id === r.client_id ? next : x))
  }
  const shown = (rows || []).filter(r => !q || r.name?.toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <header><h1 className="text-3xl sm:text-4xl font-semibold">Your families</h1><p className="text-muted mt-1">Private notes only you can see. Mark families you trust, or block someone from booking you.</p></header>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search by name" aria-label="Search families" className="w-full border border-line rounded-full px-5 py-3 bg-surface" />
      {msg && <p role="status" className="text-sm bg-sage-soft rounded-xl px-3 py-2">{msg}</p>}
      {rows === null ? <p className="text-sm text-muted">Loading…</p> : shown.length === 0
        ? <p className="bg-surface border border-line rounded-2xl p-6 text-sm text-muted">Families appear here after their first booking with you.</p>
        : <ul className="space-y-3">{shown.map(r => (
          <li key={r.client_id} className={`bg-surface border rounded-3xl p-5 ${r.blocked ? 'border-red-300' : 'border-line'}`}>
            <button onClick={() => setOpen(open === r.client_id ? null : r.client_id)} aria-expanded={open === r.client_id} className="w-full flex items-center gap-4 text-left">
              <span className="h-11 w-11 rounded-full bg-sage-soft text-matcha font-semibold flex items-center justify-center shrink-0">{(r.name || '?')[0]}</span>
              <span className="min-w-0 flex-1">
                <span className="font-semibold block">{r.name} {r.trusted && <span className="text-xs bg-sage-soft text-matcha px-2 py-0.5 rounded-full ml-1">Trusted</span>} {r.blocked && <span className="text-xs bg-red-50 text-red-700 px-2 py-0.5 rounded-full ml-1">Blocked</span>}</span>
                <span className="text-xs text-muted block">{r.completed} visit{r.completed === 1 ? '' : 's'}{r.upcoming ? ` · ${r.upcoming} upcoming` : ''}{r.last_visit ? ` · last ${new Date(r.last_visit).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}` : ''}{r.no_shows ? ` · ${r.no_shows} no-show` : ''}</span>
              </span>
              <span aria-hidden className="text-muted">{open === r.client_id ? '−' : '+'}</span>
            </button>
            {open === r.client_id && (
              <div className="mt-4 space-y-4">
                <label className="block text-sm font-medium">Private notes<textarea rows={3} maxLength={1000} defaultValue={r.note || ''} onBlur={e => e.target.value !== (r.note || '') && save(r, { note: e.target.value })} placeholder="Allergies, the dog's name, where the key is…" className="w-full mt-1 border border-line rounded-xl px-3 py-2 bg-surface" /></label>
                <div><p className="text-sm font-medium mb-2">Tags</p><div className="flex flex-wrap gap-2">{TAGS.map(t => { const on = r.tags.includes(t); return <button key={t} aria-pressed={on} onClick={() => save(r, { tags: on ? r.tags.filter(x => x !== t) : [...r.tags, t] })} className={`px-3 py-1.5 rounded-full border text-sm ${on ? 'bg-matcha text-matcha-foreground border-matcha' : 'bg-surface border-line'}`}>{t}</button> })}</div></div>
                <div className="flex flex-wrap gap-3 text-sm">
                  <button onClick={() => save(r, { trusted: !r.trusted })} className="border border-line rounded-full px-4 py-2 font-medium">{r.trusted ? 'Remove Trusted' : 'Mark as Trusted'}</button>
                  <button onClick={async () => { if (r.blocked || (await confirm('Block this family from booking you? They will not be told why.', { yes: 'Block', danger: true }))) save(r, { blocked: !r.blocked }) }} className="border border-line rounded-full px-4 py-2 font-medium text-red-700">{r.blocked ? 'Unblock' : 'Block from booking me'}</button>
                  <Link href={`/dashboard/messages?with=${r.client_id}`} className="border border-matcha text-matcha rounded-full px-4 py-2 font-semibold">Message</Link>
                </div>
              </div>
            )}
          </li>))}</ul>}
    </div>
  )
}
