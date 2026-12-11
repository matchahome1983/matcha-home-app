'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

export default function NeighborsPage() {
  const supabase = createClient()
  const [circles, setCircles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [area, setArea] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase.from('neighbor_circle_members').select('role, neighbor_circles(id, name, area_label)').eq('user_id', user.id)
    setCircles((data || []).map((r: any) => ({ role: r.role, ...(Array.isArray(r.neighbor_circles) ? r.neighbor_circles[0] : r.neighbor_circles) })).filter((c: any) => c.id))
    setLoading(false)
  }
  useEffect(() => { load(); const j = new URLSearchParams(window.location.search).get('join'); if (j) setCode(j.toUpperCase()) }, [])

  async function create() {
    setBusy(true); setMsg('')
    const { data, error } = await supabase.rpc('create_neighbor_circle', { p_name: name, p_area: area })
    setBusy(false)
    if (error || !data) setMsg('Could not create the circle. Please try again.')
    else if (data === 'limit') setMsg('You can create up to 5 circles.')
    else { setName(''); setArea(''); setMsg('Circle created. Open it to invite neighbors.'); load() }
  }
  async function join() {
    setBusy(true); setMsg('')
    const { data, error } = await supabase.rpc('join_neighbor_circle', { p_code: code })
    setBusy(false)
    if (error || !data) setMsg('That invite code was not found. Check it and try again.')
    else { setCode(''); setMsg('You joined the circle.'); load() }
  }

  const input = 'w-full border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm'
  const btn = 'bg-[#5c7d4e] text-white px-5 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50'
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Neighbors</h1>
        <p className="text-gray-600 mt-1">Private groups of nearby families. Share the Pros you trust and see who your neighbors recommend. Only members see a circle.</p>
      </div>

      {code && (
        <div className="bg-[#f0f7ed] border border-[#5c7d4e] rounded-2xl p-5">
          <p className="font-medium">You’ve been invited to a circle</p>
          <button onClick={join} disabled={busy} className={`${btn} mt-3`}>Join with code {code}</button>
        </div>
      )}

      <section>
        <h2 className="text-lg font-semibold mb-3">Your circles</h2>
        {loading ? <div className="skeleton h-20" /> : circles.length === 0 ? (
          <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6 text-center text-gray-600">You’re not in a circle yet. Start one below, or join with an invite code.</div>
        ) : (
          <div className="space-y-3">
            {circles.map(c => (
              <Link key={c.id} href={`/dashboard/neighbors/${c.id}`} className="block bg-white border border-[#f0ebe3] rounded-2xl p-5 hover:border-[#5c7d4e]">
                <p className="font-semibold">{c.name}</p>
                <p className="text-sm text-gray-500">{c.area_label || 'No area set'} · {c.role === 'owner' ? 'You started this' : 'Member'}</p>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section className="bg-white border border-[#f0ebe3] rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold">Start a circle</h2>
        <input className={input} placeholder="Circle name (for example, Maple Street Families)" value={name} onChange={e => setName(e.target.value)} maxLength={60} aria-label="Circle name" />
        <input className={input} placeholder="General area (optional, no street address)" value={area} onChange={e => setArea(e.target.value)} maxLength={60} aria-label="General area" />
        <button onClick={create} disabled={busy || name.trim().length < 2} className={btn}>Create circle</button>
      </section>

      <section className="bg-white border border-[#f0ebe3] rounded-2xl p-6 space-y-3">
        <h2 className="font-semibold">Have an invite code?</h2>
        <input className={input} placeholder="Enter code" value={code} onChange={e => setCode(e.target.value.toUpperCase())} maxLength={12} aria-label="Invite code" />
        <button onClick={join} disabled={busy || code.length < 4} className={btn}>Join circle</button>
      </section>

      {msg && <p role="status" className="text-sm text-gray-700">{msg}</p>}
    </div>
  )
}
