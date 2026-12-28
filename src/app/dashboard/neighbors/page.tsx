'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight, Plus, Ticket, Users } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { usePlan } from '@/lib/use-plan'
import UpgradeGate from '@/components/upgrade-gate'

export default function NeighborsPage() {
  const plan = usePlan()
  if (!plan.loading && !plan.plus && plan.role !== 'admin') return <UpgradeGate title="Neighbor Circles" why="Share trusted Pros with families nearby and see who they recommend." perks={['Create a Circle for your street or school','Join with an invite code','See Pros your neighbors already trust']} />
  return <Inner />
}

function Inner() {
  const supabase = createClient()
  const [circles, setCircles] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [area, setArea] = useState('')
  const [code, setCode] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function load() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    const { data } = await supabase
      .from('neighbor_circle_members')
      .select('role, neighbor_circles(id, name, area_label)')
      .eq('user_id', user.id)
    setCircles(
      (data || [])
        .map((r: any) => ({
          role: r.role,
          ...(Array.isArray(r.neighbor_circles)
            ? r.neighbor_circles[0]
            : r.neighbor_circles),
        }))
        .filter((c: any) => c.id)
    )
    setLoading(false)
  }

  useEffect(() => {
    load()
    const j = new URLSearchParams(window.location.search).get('join')
    if (j) setCode(j.toUpperCase())
  }, [])

  async function create() {
    setBusy(true)
    setMsg('')
    const { data, error } = await supabase.rpc('create_neighbor_circle', {
      p_name: name,
      p_area: area,
    })
    setBusy(false)
    if (error || !data) setMsg('Could not create the circle. Please try again.')
    else if (data === 'limit') setMsg('You can create up to 5 circles.')
    else {
      setName('')
      setArea('')
      setMsg('Circle created. Open it to invite neighbors.')
      load()
    }
  }

  async function join() {
    setBusy(true)
    setMsg('')
    const { data, error } = await supabase.rpc('join_neighbor_circle', {
      p_code: code,
    })
    setBusy(false)
    if (error || !data)
      setMsg('That invite code was not found. Check it and try again.')
    else {
      setCode('')
      setMsg('You joined the circle.')
      load()
    }
  }

  const input =
    'w-full h-11 border border-line bg-surface-subtle/60 focus:bg-surface rounded-2xl px-3.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-matcha/30 transition'
  const btn =
    'bg-matcha hover:opacity-95 text-matcha-foreground px-5 h-11 rounded-full text-sm font-semibold disabled:opacity-50 transition inline-flex items-center justify-center gap-2'

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-matcha">
          <Users className="h-3.5 w-3.5" />
          Neighborhood Trust
        </span>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight mt-1">
          Neighbors
        </h1>
        <p className="text-sm text-muted mt-1 leading-relaxed">
          Private groups of nearby families. Share the Pros you trust and see
          who your neighbors recommend. Only members see a circle.
        </p>
      </div>

      {code && (
        <div className="bg-sage-soft border border-matcha/30 rounded-3xl p-5">
          <p className="font-semibold text-sm text-ink">
            You’ve been invited to a circle
          </p>
          <button
            type="button"
            onClick={join}
            disabled={busy}
            className={`${btn} mt-3`}
          >
            Join with code {code}
          </button>
        </div>
      )}

      <section className="space-y-3">
        <h2 className="font-serif text-lg font-semibold">Your circles</h2>
        {loading ? (
          <div className="h-24 rounded-3xl bg-surface border border-line animate-pulse" />
        ) : circles.length === 0 ? (
          <div className="bg-surface border border-line rounded-3xl p-6 text-center text-sm text-muted">
            You’re not in a circle yet. Start one below, or join with an invite
            code.
          </div>
        ) : (
          <div className="space-y-3">
            {circles.map((c) => (
              <Link
                key={c.id}
                href={`/dashboard/neighbors/${c.id}`}
                className="flex items-center justify-between gap-4 bg-surface border border-line hover:border-matcha/40 rounded-2xl p-4 sm:p-5 transition"
              >
                <div>
                  <p className="font-semibold text-sm sm:text-base">{c.name}</p>
                  <p className="text-xs text-muted mt-0.5">
                    {c.area_label || 'No area set'} ·{' '}
                    {c.role === 'owner' ? 'You started this' : 'Member'}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted shrink-0" />
              </Link>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <section className="bg-surface border border-line rounded-3xl p-5 sm:p-6 space-y-3">
          <h2 className="font-semibold text-base flex items-center gap-2">
            <Plus className="h-4 w-4 text-matcha" />
            Start a circle
          </h2>
          <input
            className={input}
            placeholder="Circle name (e.g. Maple St Families)"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={60}
            aria-label="Circle name"
          />
          <input
            className={input}
            placeholder="General area (no street address)"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            maxLength={60}
            aria-label="General area"
          />
          <button
            type="button"
            onClick={create}
            disabled={busy || name.trim().length < 2}
            className={`${btn} w-full`}
          >
            Create circle
          </button>
        </section>

        <section className="bg-surface border border-line rounded-3xl p-5 sm:p-6 space-y-3 flex flex-col justify-between">
          <div className="space-y-3">
            <h2 className="font-semibold text-base flex items-center gap-2">
              <Ticket className="h-4 w-4 text-matcha" />
              Have an invite code?
            </h2>
            <input
              className={input}
              placeholder="Enter code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              maxLength={12}
              aria-label="Invite code"
            />
          </div>
          <button
            type="button"
            onClick={join}
            disabled={busy || code.length < 4}
            className={`${btn} w-full`}
          >
            Join circle
          </button>
        </section>
      </div>

      {msg && (
        <p role="status" className="text-sm font-medium text-ink px-1">
          {msg}
        </p>
      )}
    </div>
  )
}