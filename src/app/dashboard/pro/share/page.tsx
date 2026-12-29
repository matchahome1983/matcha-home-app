'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const box = 'w-full border border-line rounded-xl px-3 py-2.5 bg-surface'

export default function SharePage() {
  const sb = createClient()
  const [handle, setHandle] = useState(''), [video, setVideo] = useState('')
  const [refs, setRefs] = useState<any[]>([]), [refName, setRefName] = useState('')
  const [update, setUpdate] = useState('')
  const [msg, setMsg] = useState('')
  const [uid, setUid] = useState('')
  const [SITE, setSite] = useState('')
  useEffect(() => setSite(window.location.origin), [])

  async function load() {
    const { data: { user } } = await sb.auth.getUser(); if (!user) return
    setUid(user.id)
    const { data: ex } = await sb.rpc('pro_extras', { p_pro: user.id }); const e = ex?.[0]
    if (e) { setHandle(e.handle || ''); setVideo(e.intro_video_url || '') }
    const { data: r } = await sb.from('pro_references').select('*').eq('pro_id', user.id).order('created_at', { ascending: false })
    setRefs(r || [])
  }
  useEffect(() => { load() }, [])
  const say = (m: string) => { setMsg(m); window.scrollTo({ top: 0, behavior: 'smooth' }) }
  const link = handle ? `${SITE}/p/${handle}` : ''

  async function saveHandle() { const { data, error } = await sb.rpc('set_pro_handle', { p_handle: handle }); say(error ? 'Could not save.' : data === 'ok' ? 'Your link is saved.' : data) }
  async function saveVideo() { const { data, error } = await sb.rpc('set_pro_video', { p_url: video }); say(error ? 'Could not save.' : data === 'ok' ? 'Video link saved.' : data) }
  async function askRef() { const { data, error } = await sb.rpc('request_reference', { p_name: refName }); if (error || String(data).startsWith('err:')) return say(error ? 'Could not create the link.' : String(data).slice(4)); setRefName(''); say('Link created. Copy it below and send it.'); load() }
  async function vis(id: string, show: boolean) { await sb.rpc('set_reference_visibility', { p_id: id, p_show: show }); load() }
  async function blast() { const { data, error } = await sb.rpc('pro_send_update', { p_text: update }); if (error) return say('Could not send.'); if (String(data).startsWith('ok:')) { setUpdate(''); say(`Sent to ${String(data).slice(3)} families.`) } else say(data) }
  async function copy(t: string) { try { await navigator.clipboard.writeText(t); say('Copied.') } catch { say('Copy this link: ' + t) } }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header><h1 className="text-3xl sm:text-4xl font-semibold">Share and grow</h1><p className="text-muted mt-1">Tools to bring your own families to Matcha Home and keep them booking.</p></header>
      {msg && <p role="status" className="text-sm bg-sage-soft rounded-xl px-3 py-2">{msg}</p>}

      <section className="bg-surface border border-line rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold">Your page link</h2>
        <p className="text-sm text-muted">Put it in your texts, flyers and social bios. Families open your page, then sign up free to book you.</p>
        <div className="flex items-center gap-2"><span className="text-sm text-muted shrink-0">{SITE.replace(/^https?:\/\//, '')}/p/</span><input value={handle} onChange={e => setHandle(e.target.value.toLowerCase())} maxLength={30} placeholder="maria" className={box} aria-label="Page link name" /></div>
        <div className="flex flex-wrap gap-2"><button onClick={saveHandle} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2">Save link</button>
          {link && <><button onClick={() => copy(link)} className="border border-line rounded-full px-5 py-2 font-medium">Copy link</button>
          <a href={`sms:?&body=${encodeURIComponent('Book me on Matcha Home: ' + link)}`} className="border border-line rounded-full px-5 py-2 font-medium">Text it</a></>}</div>
      </section>

      <section className="bg-surface border border-line rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold">Intro video</h2>
        <p className="text-sm text-muted">A 30-second hello builds trust fast. Paste a YouTube, Vimeo or Loom link.</p>
        <input value={video} onChange={e => setVideo(e.target.value)} placeholder="https://" className={box} aria-label="Video link" />
        <button onClick={saveVideo} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2">Save video</button>
      </section>

      <section className="bg-surface border border-line rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold">References</h2>
        <p className="text-sm text-muted">Ask a past employer or family to write a few lines. You choose which ones appear on your profile. They are labelled as not verified by Matcha Home.</p>
        <div className="flex gap-2"><input value={refName} onChange={e => setRefName(e.target.value)} placeholder="Their name (optional)" className={box} aria-label="Name of person to ask" /><button onClick={askRef} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 shrink-0">Get link</button></div>
        <ul className="space-y-3">{refs.map(r => (
          <li key={r.id} className="border border-line rounded-2xl p-4 text-sm">
            {r.status === 'requested' ? <><p className="font-medium">Waiting for {r.ask_name || 'a reply'}</p><button onClick={() => copy(`${SITE}/reference/${r.token}`)} className="text-matcha underline mt-1">Copy link to send</button></>
              : <><p>“{r.body}”</p><p className="text-muted mt-1">{r.ref_name}, {r.relationship}</p>
                <button onClick={() => vis(r.id, r.status !== 'shown')} className="mt-2 text-matcha font-semibold">{r.status === 'shown' ? 'Hide from my profile' : 'Show on my profile'}</button></>}
          </li>))}</ul>
      </section>

      <section className="bg-surface border border-line rounded-3xl p-5 space-y-3">
        <h2 className="font-semibold">Tell your families you have openings</h2>
        <p className="text-sm text-muted">Sends a notification to families you have worked with in the past year. One update a week, no links or phone numbers.</p>
        <textarea value={update} onChange={e => setUpdate(e.target.value)} rows={3} maxLength={240} placeholder="I have a few evenings open next week." className={box} aria-label="Update" />
        <div className="flex items-center justify-between"><span className="text-xs text-muted">{update.length}/240</span><button onClick={blast} disabled={update.trim().length < 5} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2 disabled:opacity-50">Send update</button></div>
      </section>
    </div>
  )
}
