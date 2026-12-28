'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function LeadRow({ lead }: { lead: any }) {
  const [status, setStatus] = useState<string>(lead.status)
  const [note, setNote] = useState<string>(lead.admin_note || '')
  const [msg, setMsg] = useState('')
  async function save(s = status) {
    const { error } = await createClient().rpc('admin_update_lead', { p_id: lead.id, p_status: s, p_note: note })
    setMsg(error ? error.message : 'Saved')
  }
  return (
    <li className="bg-surface border border-line rounded-2xl p-4 space-y-2">
      <div className="flex flex-wrap justify-between gap-2">
        <p className="font-semibold">{lead.name || '(no name)'} <span className="text-xs font-normal text-muted">{lead.kind}{lead.consent ? ', ok to email' : ''}</span></p>
        <p className="text-xs text-muted">{new Date(lead.created_at).toLocaleDateString()} · {lead.source || 'site'}</p>
      </div>
      <p className="text-sm"><a className="underline" href={`mailto:${lead.email}`}>{lead.email}</a>{lead.city ? ` · ${lead.city}` : ''}{lead.zip ? ` ${lead.zip}` : ''}</p>
      {lead.message && <p className="text-sm text-muted whitespace-pre-wrap">{lead.message}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <label className="sr-only" htmlFor={'s' + lead.id}>Status</label>
        <select id={'s' + lead.id} value={status} onChange={(e) => { setStatus(e.target.value); save(e.target.value) }} className="bg-surface border border-line rounded-full px-3 py-1.5 text-sm">
          {['new', 'contacted', 'joined', 'closed'].map((s) => <option key={s}>{s}</option>)}
        </select>
        <label className="sr-only" htmlFor={'n' + lead.id}>Note</label>
        <input id={'n' + lead.id} value={note} onChange={(e) => setNote(e.target.value)} onBlur={() => save()} placeholder="Note" className="flex-1 min-w-[10rem] bg-surface border border-line rounded-full px-3 py-1.5 text-sm" />
        {msg && <span className="text-xs text-muted" role="status">{msg}</span>}
      </div>
    </li>
  )
}
