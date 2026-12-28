'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Doc = { id: string; pro_id: string; pro_name: string | null; kind: string; file_path: string; created_at: string }

export default function AdminDocuments() {
  const supabase = createClient()
  const [docs, setDocs] = useState<Doc[]>([])
  const [err, setErr] = useState('')
  async function load() {
    const { data, error } = await supabase.rpc('admin_pending_documents')
    if (error) setErr('Not allowed or not set up: ' + error.message); else setDocs(data || [])
  }
  useEffect(() => { load() }, []) // eslint-disable-line

  async function view(path: string) {
    const { data, error } = await supabase.storage.from('pro-docs').createSignedUrl(path, 120)
    if (error || !data) return setErr(error?.message || 'Could not open file')
    window.open(data.signedUrl, '_blank', 'noopener')
  }
  async function review(id: string, status: 'approved' | 'rejected') {
    const note = status === 'rejected' ? window.prompt('Tell the Pro what to fix:') || '' : ''
    if (status === 'rejected' && !note) return
    const { data, error } = await supabase.rpc('admin_review_document', { p_id: id, p_status: status, p_note: note || null })
    if (error || data !== 'ok') return setErr(error?.message || String(data))
    load()
  }
  return (
    <div className="max-w-3xl mx-auto p-4">
      <h1 className="text-2xl font-semibold mb-4">Pro documents to review</h1>
      {err && <p className="text-sm mb-3">{err}</p>}
      {docs.length === 0 && !err && <p className="text-muted">Nothing waiting.</p>}
      <div className="space-y-3">
        {docs.map((d) => (
          <div key={d.id} className="bg-surface border border-line rounded-xl p-4 flex flex-wrap items-center gap-3 justify-between">
            <div><div className="font-medium">{d.pro_name || d.pro_id}</div>
              <div className="text-sm text-muted">{d.kind} · {new Date(d.created_at).toLocaleString()}</div></div>
            <div className="flex gap-2">
              <button className="px-3 py-1.5 rounded-full border border-line text-sm" onClick={() => view(d.file_path)}>Open</button>
              <button className="px-3 py-1.5 rounded-full bg-matcha text-matcha-foreground text-sm" onClick={() => review(d.id, 'approved')}>Approve</button>
              <button className="px-3 py-1.5 rounded-full border border-line text-sm" onClick={() => review(d.id, 'rejected')}>Reject</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
