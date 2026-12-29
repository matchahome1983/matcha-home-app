'use client'

import { use, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ReferencePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params)
  const [info, setInfo] = useState<any | null | undefined>(undefined)
  const [name, setName] = useState(''), [rel, setRel] = useState(''), [body, setBody] = useState('')
  const [err, setErr] = useState(''), [done, setDone] = useState(false), [busy, setBusy] = useState(false)
  useEffect(() => { createClient().rpc('reference_by_token', { p_token: token }).then(({ data }: any) => { setInfo(data ?? null); if (data?.ask_name) setName(data.ask_name) }) }, [token])
  async function send(e: React.FormEvent) {
    e.preventDefault(); setErr(''); setBusy(true)
    const { data, error } = await createClient().rpc('submit_reference', { p_token: token, p_name: name, p_rel: rel, p_body: body })
    setBusy(false)
    if (error) return setErr('Something went wrong. Please try again.')
    if (data !== 'ok') return setErr(data)
    setDone(true)
  }
  const box = 'w-full border border-line rounded-xl px-3 py-2.5 bg-surface'
  return (
    <main className="min-h-dvh bg-canvas flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-lg bg-surface border border-line rounded-3xl p-6 sm:p-8 space-y-4">
        <p className="text-sm font-semibold text-matcha">Matcha Home</p>
        {info === undefined ? <p className="text-sm text-muted">Loading…</p>
          : info === null || !info.open ? <><h1 className="text-2xl font-semibold">This link is no longer active</h1><p className="text-sm text-muted">It may have already been used. Thank you for helping a local Pro.</p></>
          : done ? <><h1 className="text-2xl font-semibold">Thank you!</h1><p className="text-sm text-muted">{info.pro_name} will review your note and decide whether to show it on their profile.</p></>
          : <form onSubmit={send} className="space-y-4">
              <h1 className="text-2xl font-semibold">Write a reference for {info.pro_name}</h1>
              <p className="text-sm text-muted">A few honest sentences help families choose. No links, emails or phone numbers, please.</p>
              <label className="block text-sm font-medium">Your name<input required maxLength={60} value={name} onChange={e => setName(e.target.value)} className={box} /></label>
              <label className="block text-sm font-medium">How do you know {info.pro_name}?<input required maxLength={60} value={rel} onChange={e => setRel(e.target.value)} placeholder="Parent of two, neighbor, former employer" className={box} /></label>
              <label className="block text-sm font-medium">Your reference<textarea required minLength={20} maxLength={600} rows={5} value={body} onChange={e => setBody(e.target.value)} className={box} /></label>
              {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
              <button disabled={busy} className="w-full bg-matcha text-matcha-foreground font-semibold rounded-full py-3 disabled:opacity-60">{busy ? 'Sending…' : 'Send reference'}</button>
            </form>}
      </div>
    </main>
  )
}
