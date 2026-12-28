'use client'

// Admin: Pro approvals. One card per Pro, with their ID, background check and LiveScan, and everything needed to decide.
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

type Doc = { id: string; kind: string; status: 'pending' | 'approved' | 'rejected'; file_path: string; note: string | null; created_at: string }
type Row = {
  id: string; name: string | null; email: string | null; city: string | null; created_at: string; services: string[]
  needs_livescan: boolean; docs: Doc[]; verified: { kind: string; expires_at: string | null }[]; live: boolean; pending: number; waiting_since: string | null
}

const KINDS: [string, string][] = [['id', 'Photo ID'], ['background', 'Background check'], ['livescan', 'LiveScan (childcare, Parent Support)']]
const REASONS = ['The photo is blurry or cut off', 'The document has expired', 'The name does not match the profile', 'This is the wrong type of document', 'Other (explain below)']
const TABS = [['review', 'Needs review'], ['waiting', 'Waiting on Pro'], ['live', 'Live'], ['all', 'All']] as const
const ago = (iso: string) => { const h = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 3600000)); return h < 1 ? 'just now' : h < 48 ? `${h}h ago` : `${Math.round(h / 24)} days ago` }

export default function ProQueue() {
  const supabase = createClient()
  const router = useRouter()
  const [rows, setRows] = useState<Row[] | null>(null)
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('review')
  const [q, setQ] = useState('')
  const [err, setErr] = useState('')
  const [ok, setOk] = useState('')
  const [busy, setBusy] = useState('')
  const [reject, setReject] = useState<{ doc: string; reason: string; note: string } | null>(null)

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { router.push('/login'); return }
    const { data, error } = await supabase.rpc('admin_pro_queue')
    if (error) { setErr(error.message.includes('not allowed') ? 'Admins only.' : 'Could not load. Run v7-2.sql in Supabase first. ' + error.message); setRows([]); return }
    setRows((data as Row[]) || [])
  }, [])
  useEffect(() => { load() }, [load])

  const counts = useMemo(() => ({
    review: (rows || []).filter(r => r.pending > 0).length,
    waiting: (rows || []).filter(r => r.pending === 0 && !r.live).length,
    live: (rows || []).filter(r => r.live).length,
    all: (rows || []).length,
  }), [rows])
  const list = (rows || []).filter(r => {
    if (tab === 'review' && !(r.pending > 0)) return false
    if (tab === 'waiting' && !(r.pending === 0 && !r.live)) return false
    if (tab === 'live' && !r.live) return false
    const s = q.trim().toLowerCase()
    return !s || (r.name || '').toLowerCase().includes(s) || (r.email || '').toLowerCase().includes(s) || (r.city || '').toLowerCase().includes(s)
  })

  async function open(path: string) {
    const { data, error } = await supabase.storage.from('pro-docs').createSignedUrl(path, 120)
    if (error || !data) return setErr(error?.message || 'Could not open the file')
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  }
  async function review(id: string, status: 'approved' | 'rejected', note?: string) {
    setBusy(id); setErr(''); setOk('')
    const { data, error } = await supabase.rpc('admin_review_document', { p_id: id, p_status: status, p_note: note || null })
    setBusy('')
    if (error || data !== 'ok') return setErr(error?.message || String(data))
    setOk(status === 'approved' ? 'Approved. The Pro has been notified.' : 'Sent back. The Pro has been told what to fix.')
    setReject(null); load()
  }
  async function setExpiry(pro: string, kind: string, value: string) {
    const { data, error } = await supabase.rpc('admin_set_expiry', { p_pro: pro, p_kind: kind, p_expires: value || null })
    if (error || data !== 'ok') return setErr(error?.message || String(data))
    setOk('Expiry saved.'); load()
  }

  const pill = (s: string) => s === 'approved' || s === 'verified' ? 'bg-sage-soft text-matcha' : s === 'pending' ? 'bg-amber-100 text-amber-800' : s === 'rejected' ? 'bg-red-50 text-red-700' : 'bg-surface-subtle text-muted'
  const btn = 'px-3 py-1.5 rounded-full border border-line text-sm font-medium disabled:opacity-50'

  return (
    <div className="max-w-4xl mx-auto">
      <div className="flex items-center justify-between mb-4"><h1 className="text-3xl font-semibold">Pro approvals</h1><Link href="/dashboard/admin/pipeline" className="text-sm font-semibold text-matcha">Recruiting pipeline</Link></div>
      <div className="flex flex-wrap gap-2 mb-3" role="tablist" aria-label="Filter">
        {TABS.map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-full text-sm font-medium ${tab === k ? 'bg-matcha text-matcha-foreground' : 'border border-line'}`}>{label} <span className="tabular-nums opacity-80">{counts[k]}</span></button>)}
      </div>
      <input value={q} onChange={e => setQ(e.target.value)} placeholder="Search name, email or city" aria-label="Search" className="w-full border border-line rounded-xl px-4 py-2.5 mb-4 bg-surface" />
      {err && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">{err}</p>}
      {ok && <p role="status" className="text-sm text-green-800 bg-green-50 rounded-xl px-3 py-2 mb-3">{ok}</p>}
      {rows === null && <p className="text-muted">Loading…</p>}
      {rows && list.length === 0 && !err && <p className="text-muted bg-surface border border-line rounded-2xl p-6">{tab === 'review' ? 'Nothing waiting for review. Nice.' : 'Nobody here.'}</p>}

      <div className="space-y-4">
        {list.map(r => {
          const kinds = KINDS.filter(([k]) => k !== 'livescan' || r.needs_livescan || r.docs.some(d => d.kind === 'livescan'))
          return (
            <section key={r.id} className="bg-surface border border-line rounded-2xl p-5" aria-label={r.name || 'Pro'}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-semibold text-lg truncate">{r.name || 'No name yet'}</h2>
                  <p className="text-sm text-muted truncate">{r.email}{r.city ? ` · ${r.city}` : ''} · joined {ago(r.created_at)}</p>
                  {r.services.length > 0 && <p className="text-xs text-muted mt-1">Offers: {r.services.join(', ')}</p>}
                </div>
                <div className="flex flex-col items-end gap-1">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${r.live ? 'bg-sage-soft text-matcha' : r.pending ? 'bg-amber-100 text-amber-800' : 'bg-surface-subtle text-muted'}`}>{r.live ? 'Live' : r.pending ? `${r.pending} to review` : 'Not live yet'}</span>
                  {r.waiting_since && <span className="text-xs text-muted">waiting {ago(r.waiting_since)}</span>}
                </div>
              </div>

              <ul className="mt-4 divide-y divide-line">
                {kinds.map(([k, label]) => {
                  const d = r.docs.find(x => x.kind === k)
                  const v = r.verified.find(x => x.kind === k)
                  const state = v ? 'verified' : d ? d.status : 'missing'
                  return (
                    <li key={k} className="py-3">
                      <div className="flex flex-wrap items-center gap-2 justify-between">
                        <div><p className="text-sm font-medium">{label}</p><p className="text-xs text-muted">{d ? `Uploaded ${ago(d.created_at)}` : 'Nothing uploaded'}{d?.status === 'rejected' && d.note ? ` · sent back: ${d.note}` : ''}</p></div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full capitalize ${pill(state)}`}>{state}</span>
                          {d && <button className={btn} onClick={() => open(d.file_path)}>Open file</button>}
                          {d && d.status === 'pending' && <>
                            <button className="px-3 py-1.5 rounded-full bg-matcha text-matcha-foreground text-sm font-medium disabled:opacity-50" disabled={busy === d.id} onClick={() => review(d.id, 'approved')}>Approve</button>
                            <button className={btn} onClick={() => setReject({ doc: d.id, reason: REASONS[0], note: '' })}>Request changes</button>
                          </>}
                        </div>
                      </div>
                      {v && k !== 'id' && (
                        <label className="mt-2 flex items-center gap-2 text-xs text-muted">Valid until
                          <input type="date" defaultValue={v.expires_at ? v.expires_at.slice(0, 10) : ''} onBlur={e => { if ((e.target.value || '') !== (v.expires_at ? v.expires_at.slice(0, 10) : '')) setExpiry(r.id, k, e.target.value) }} className="border border-line rounded-lg px-2 py-1 bg-surface text-ink" />
                          <span>(leave empty for no expiry)</span>
                        </label>
                      )}
                      {reject && d && reject.doc === d.id && (
                        <div className="mt-3 bg-surface-subtle rounded-xl p-3 space-y-2">
                          <label className="block text-xs text-muted">What needs fixing?
                            <select value={reject.reason} onChange={e => setReject({ ...reject, reason: e.target.value })} className="block w-full mt-1 border border-line rounded-lg px-2 py-2 bg-surface text-ink text-sm">{REASONS.map(x => <option key={x}>{x}</option>)}</select>
                          </label>
                          <label className="block text-xs text-muted">Extra note for the Pro (optional, no links)
                            <textarea value={reject.note} onChange={e => setReject({ ...reject, note: e.target.value })} rows={2} maxLength={200} className="block w-full mt-1 border border-line rounded-lg px-2 py-2 bg-surface text-ink text-sm" />
                          </label>
                          <div className="flex gap-2">
                            <button className="px-3 py-1.5 rounded-full bg-matcha text-matcha-foreground text-sm font-medium" onClick={() => review(d.id, 'rejected', `${reject.reason}.${reject.note ? ' ' + reject.note : ''}`)}>Send back to Pro</button>
                            <button className={btn} onClick={() => setReject(null)}>Cancel</button>
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>
              <div className="flex flex-wrap gap-4 mt-3 text-sm font-semibold text-matcha">
                <Link href={`/dashboard/messages?with=${r.id}`}>Message</Link>
                <Link href={`/dashboard/admin/users/${r.id}`}>Open account</Link>
              </div>
            </section>
          )
        })}
      </div>
    </div>
  )
}
