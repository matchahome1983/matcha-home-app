'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

export default function CircleDetailPage() {
  const { confirm } = useToast()
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const supabase = createClient()
  const [circle, setCircle] = useState<any>(null)
  const [count, setCount] = useState(0)
  const [recs, setRecs] = useState<any[]>([])
  const [mine, setMine] = useState<any[]>([])
  const [pick, setPick] = useState('')
  const [note, setNote] = useState('')
  const [msg, setMsg] = useState('')
  const [copied, setCopied] = useState(false)
  const [uid, setUid] = useState('')
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setUid(user.id)
    const { data: c } = await supabase.from('neighbor_circles').select('*').eq('id', id).single()
    setCircle(c)
    if (c) {
      const { count: n } = await supabase.from('neighbor_circle_members').select('user_id', { count: 'exact', head: true }).eq('circle_id', id)
      setCount(n || 0)
      const { data: r } = await supabase.from('circle_recommendations').select('*').eq('circle_id', id).order('created_at', { ascending: false })
      const ids = [...new Set((r || []).map((x: any) => x.pro_id))]
      const { data: pros } = ids.length ? await supabase.from('pro_public').select('id, full_name, city, hourly_rate').in('id', ids) : { data: [] as any[] }
      const byId = Object.fromEntries((pros || []).map((p: any) => [p.id, p]))
      setRecs((r || []).map((x: any) => ({ ...x, pro: byId[x.pro_id] })).filter((x: any) => x.pro))
      const { data: cm } = await supabase.from('circle_members').select('pro_id').eq('client_id', user.id)
      const mids = (cm || []).map((x: any) => x.pro_id)
      const { data: mp } = mids.length ? await supabase.from('pro_public').select('id, full_name').in('id', mids) : { data: [] as any[] }
      setMine(mp || [])
    }
    setLoading(false)
  }, [id])
  useEffect(() => { load() }, [load])

  const link = circle ? `${typeof window !== 'undefined' ? window.location.origin : ''}/dashboard/neighbors?join=${circle.invite_code}` : ''
  async function copy() { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {} }
  async function share() { try { await navigator.share({ title: circle.name, text: `Join our neighborhood circle on Matcha Home: ${circle.name}`, url: link }) } catch {} }

  async function recommend() {
    setMsg('')
    const { data, error } = await supabase.rpc('recommend_pro', { p_circle: id, p_pro: pick, p_note: note })
    if (error || data !== 'ok') setMsg(data === 'not_allowed' ? 'That Pro has chosen not to be shared.' : 'Could not add the recommendation.')
    else { setPick(''); setNote(''); setMsg('Recommendation shared with your circle.'); load() }
  }
  async function removeRec(recId: string) { await supabase.from('circle_recommendations').delete().eq('id', recId); load() }
  async function leave() {
    if (!(await confirm('Leave this circle?', { yes: 'Leave' }))) return
    await supabase.from('neighbor_circle_members').delete().eq('circle_id', id).eq('user_id', uid)
    router.push('/dashboard/neighbors')
  }

  if (loading) return <div className="skeleton h-40 max-w-2xl mx-auto" />
  if (!circle) return <p className="text-muted">Circle not found, or you’re not a member.</p>

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Link href="/dashboard/neighbors" className="text-sm text-matcha">← Neighbors</Link>
      <div>
        <h1 className="text-2xl font-semibold">{circle.name}</h1>
        <p className="text-muted">{circle.area_label || 'No area set'} · {count} {count === 1 ? 'family' : 'families'}</p>
      </div>

      <section className="bg-surface border border-line rounded-2xl p-6">
        <h2 className="font-semibold mb-1">Invite neighbors</h2>
        <p className="text-sm text-muted mb-3">Anyone with this link can join, so share it only with people you know.</p>
        <div className="flex gap-2">
          <input readOnly value={link} aria-label="Invite link" className="flex-1 min-w-0 border border-line rounded-xl px-3 py-2 text-sm" />
          <button onClick={copy} className="bg-matcha text-matcha-foreground px-4 py-2 rounded-xl text-sm font-medium">{copied ? 'Copied' : 'Copy'}</button>
        </div>
        {typeof navigator !== 'undefined' && 'share' in navigator && <button onClick={share} className="mt-3 border border-line px-4 py-2 rounded-xl text-sm font-medium">Share…</button>}
      </section>

      <section>
        <h2 className="text-lg font-semibold mb-3">Recommended by neighbors</h2>
        {recs.length === 0 ? <div className="bg-surface border border-line rounded-2xl p-6 text-center text-muted">No recommendations yet. Be the first to share a Pro you trust.</div> : (
          <div className="space-y-3">
            {recs.map(r => (
              <div key={r.id} className="bg-surface border border-line rounded-2xl p-5 flex items-start justify-between gap-3">
                <Link href={`/dashboard/pro/${r.pro.id}`} className="min-w-0">
                  <p className="font-semibold">{r.pro.full_name}</p>
                  <p className="text-sm text-muted">{r.pro.city}{r.pro.hourly_rate ? ` · $${r.pro.hourly_rate}/hr` : ''}</p>
                  {r.note && <p className="text-sm text-ink mt-1">“{r.note}”</p>}
                </Link>
                {r.recommended_by === uid && <button onClick={() => removeRec(r.id)} className="text-xs text-muted underline flex-shrink-0">Remove</button>}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="bg-surface border border-line rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold">Recommend a Pro</h2>
        {mine.length === 0 ? (
          <p className="text-sm text-muted">Save a Pro to <Link href="/dashboard/search" className="text-matcha underline">Your Circle</Link> first, then you can recommend them here.</p>
        ) : (
          <>
            <select aria-label="Choose a Pro" value={pick} onChange={e => setPick(e.target.value)} className="w-full border border-line rounded-xl px-3 py-2.5 text-sm">
              <option value="">Choose a Pro from Your Circle</option>
              {mine.map(p => <option key={p.id} value={p.id}>{p.full_name}</option>)}
            </select>
            <input value={note} onChange={e => setNote(e.target.value)} maxLength={200} placeholder="Why do you recommend them? (optional)" aria-label="Note" className="w-full border border-line rounded-xl px-3 py-2.5 text-sm" />
            <button onClick={recommend} disabled={!pick} className="bg-matcha text-matcha-foreground px-5 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50">Share with circle</button>
          </>
        )}
        <p className="text-xs text-muted">Only circle members see recommendations. Your name is not shown next to them.</p>
      </section>

      {msg && <p role="status" className="text-sm text-ink">{msg}</p>}
      <button onClick={leave} className="text-sm text-muted underline">Leave this circle</button>
    </div>
  )
}
