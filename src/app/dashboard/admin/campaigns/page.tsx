'use client'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

const SEGMENTS: [string, string][] = [
  ['families_never_booked', 'Families who signed up but never booked'],
  ['families_viewed_not_booked', 'Families who looked at Pros but never booked'],
  ['families_inactive_30d', 'Families who have not booked in 30 days'],
  ['families_repeat', 'Loyal families (3+ finished visits)'],
  ['lite_families', 'Families on the free plan'],
  ['plus_canceling', 'Plus members who are cancelling'],
  ['pros_no_hours', 'Live Pros with no weekly hours'],
  ['pros_top', 'Top Pros'],
  ['families_inactive_60d', 'Families who have not booked in 60 days'],
  ['plus_members', 'Plus members'],
  ['all_families', 'All families'],
  ['pros_not_live', 'Pros not live yet'],
  ['pros_badge_expiring_30d', 'Pros with a badge expiring in 30 days'],
  ['pros_live', 'Live Pros'],
  ['all_pros', 'All Pros'],
  ['leads_family', 'Website leads: families (said OK to email)'],
  ['leads_pro', 'Website leads: Pros (said OK to email)'],
]
export default function CampaignsPage() {
  const { confirm } = useToast()
  const supabase = createClient()
  const [list, setList] = useState<any[]>([])
  const [f, setF] = useState({ name: '', segment: SEGMENTS[0][0], subject: '', body: 'Hi {{first_name}},\n\n' })
  const [count, setCount] = useState<number | null>(null)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('campaigns').select('*').order('created_at', { ascending: false }).limit(30)
    setList(data || [])
  }, [supabase])
  useEffect(() => { load() }, [load])
  useEffect(() => { setCount(null); supabase.rpc('admin_segment_count', { p_segment: f.segment }).then(({ data }) => setCount(typeof data === 'number' ? data : null)) }, [f.segment, supabase])

  async function create() {
    setMsg('')
    if (!f.name.trim() || !f.subject.trim() || f.body.trim().length < 20) { setMsg('Add a name, a subject and a message.'); return }
    const { data: { user } } = await supabase.auth.getUser()
    const { error } = await supabase.from('campaigns').insert({ ...f, created_by: user?.id })
    if (error) setMsg(error.message); else { setF({ ...f, name: '', subject: '', body: 'Hi {{first_name}},\n\n' }); setMsg('Draft saved. Send it from the list below.'); load() }
  }
  async function send(id: string, total: number) {
    if (!(await confirm(`Send this to about ${total} people now? It cannot be undone.`, { yes: 'Send now', danger: true }))) return
    setBusy(id); setMsg('')
    let sent = 0
    for (let i = 0; i < 100; i++) {   // keeps going in batches until nobody is waiting
      const r = await fetch('/api/admin/campaign-send', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id }) })
      const j = await r.json()
      if (!r.ok) { setMsg(j.error || 'Failed'); break }
      sent += j.sent; setMsg(`Sent ${sent} so far, ${j.remaining} waiting…`)
      if (!j.remaining) { setMsg(`Done. Sent ${sent}.`); break }
    }
    setBusy(''); load()
  }
  const input = 'w-full bg-surface border border-line rounded-xl px-3 py-2 text-sm'
  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl sm:text-4xl font-semibold">Email campaigns</h1><p className="text-muted mt-1">Marketing email to a group. Everyone who unsubscribed is skipped automatically. Booking and safety messages are separate and never blocked.</p></div>
      <div className="bg-surface border border-line rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold">New campaign</h2>
        <label className="block text-sm">Name (only you see it)<input className={input} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></label>
        <label className="block text-sm">Who gets it
          <select className={input} value={f.segment} onChange={(e) => setF({ ...f, segment: e.target.value })}>{SEGMENTS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
        </label>
        <p className="text-xs text-muted" role="status">{count === null ? 'Counting…' : `About ${count} people (after removing unsubscribes).`}</p>
        <label className="block text-sm">Subject<input className={input} maxLength={150} value={f.subject} onChange={(e) => setF({ ...f, subject: e.target.value })} /></label>
        <label className="block text-sm">Message (use {'{{first_name}}'} for their first name)<textarea className={input} rows={8} value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
        <p className="text-xs text-muted">An unsubscribe link and your mailing address are added to every email automatically.</p>
        <button type="button" onClick={create} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2.5 text-sm">Save draft</button>
      </div>
      {msg && <p className="text-sm" role="status">{msg}</p>}
      <ul className="space-y-2">{list.map((c) => (
        <li key={c.id} className="bg-surface border border-line rounded-2xl p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
          <span><b>{c.name}</b> · {c.subject}<br /><span className="text-xs text-muted">{SEGMENTS.find((s) => s[0] === c.segment)?.[1]} · {c.status}{c.sent_at ? ' ' + new Date(c.sent_at).toLocaleDateString() : ''}</span></span>
          {c.status !== 'sent' && <button type="button" disabled={!!busy} onClick={() => send(c.id, c.segment === f.segment && count ? count : 0)} className="bg-surface border border-line rounded-full px-4 py-2 font-semibold disabled:opacity-50">{busy === c.id ? 'Sending…' : c.status === 'sending' ? 'Continue sending' : 'Send'}</button>}
        </li>))}</ul>
    </div>
  )
}
