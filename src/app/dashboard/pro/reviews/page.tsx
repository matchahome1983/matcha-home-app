'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ProReviewsPage() {
  const sb = createClient()
  const [rows, setRows] = useState<any[] | null>(null)
  const [draft, setDraft] = useState<Record<string, string>>({})
  const [msg, setMsg] = useState('')
  async function load() {
    const { data: { user } } = await sb.auth.getUser()
    if (!user) return
    const { data } = await sb.rpc('pro_reviews_full', { p_pro: user.id })
    setRows(data || [])
  }
  useEffect(() => { load() }, [])
  async function send(id: string) {
    const { data, error } = await sb.rpc('reply_to_review', { p_review: id, p_reply: draft[id] || '' })
    setMsg(error ? 'Could not save your reply.' : data === 'ok' ? 'Reply saved.' : data)
    if (!error && data === 'ok') { setDraft({ ...draft, [id]: '' }); load() }
  }
  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h1 className="text-3xl sm:text-4xl font-semibold">Reviews</h1>
      {msg && <p role="status" className="text-sm bg-sage-soft rounded-xl px-3 py-2">{msg}</p>}
      {rows === null ? <p className="text-sm text-muted">Loading…</p> : rows.length === 0 ? <p className="text-sm text-muted bg-surface border border-line rounded-2xl p-6">No reviews yet. They appear after a finished visit.</p> : rows.map(r => (
        <article key={r.id} className="bg-surface border border-line rounded-3xl p-5">
          <p className="font-semibold">{'★'.repeat(r.rating)}<span className="opacity-25">{'★'.repeat(5 - r.rating)}</span> <span className="font-normal text-muted text-sm">· {r.reviewer_name}</span></p>
          {r.comment && <p className="mt-2 text-sm">{r.comment}</p>}
          {r.pro_reply ? (
            <div className="mt-3 bg-sage-soft rounded-2xl p-3 text-sm"><p className="text-xs font-semibold text-matcha">Your reply</p><p className="mt-1">{r.pro_reply}</p>
              <button onClick={() => { setDraft({ ...draft, [r.id]: r.pro_reply }); }} className="text-xs text-matcha underline mt-2">Edit</button></div>
          ) : null}
          {(!r.pro_reply || draft[r.id] !== undefined) && (
            <div className="mt-3"><label className="sr-only" htmlFor={`rp-${r.id}`}>Reply</label>
              <textarea id={`rp-${r.id}`} maxLength={600} rows={2} placeholder="Say thank you. Keep it kind and short." value={draft[r.id] ?? ''} onChange={e => setDraft({ ...draft, [r.id]: e.target.value })} className="w-full border border-line rounded-xl px-3 py-2 text-sm bg-surface" />
              <button onClick={() => send(r.id)} disabled={!(draft[r.id] || '').trim()} className="mt-2 bg-matcha text-matcha-foreground text-sm font-semibold rounded-full px-5 py-2 disabled:opacity-50">Post reply</button></div>
          )}
        </article>
      ))}
    </div>
  )
}
