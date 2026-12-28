'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : '—')

function Funnel({ title, steps }: { title: string; steps: [string, number][] }) {
  const top = Math.max(1, steps[0][1])
  return (
    <section className="bg-surface border border-line rounded-3xl p-5">
      <h2 className="font-semibold mb-4">{title}</h2>
      <ol className="space-y-3">
        {steps.map(([l, n], i) => (
          <li key={l}>
            <div className="flex justify-between text-sm"><span>{l}</span><span className="font-semibold">{n}{i > 0 && <span className="text-muted font-normal"> · {pct(n, steps[i - 1][1])} of previous</span>}</span></div>
            <div className="h-2.5 bg-surface-subtle rounded-full mt-1"><div className="h-full bg-matcha rounded-full" style={{ width: `${Math.max(2, (n / top) * 100)}%` }} /></div>
          </li>
        ))}
      </ol>
    </section>
  )
}
const Tile = ({ l, v, n }: { l: string; v: React.ReactNode; n?: string }) => <div className="bg-surface border border-line rounded-2xl p-4"><p className="text-xs text-muted">{l}</p><p className="text-2xl font-semibold mt-0.5">{v}</p>{n && <p className="text-xs text-muted">{n}</p>}</div>
const Top = ({ title, rows }: { title: string; rows: { name: string; n: number }[] }) => (
  <section className="bg-surface border border-line rounded-3xl p-5"><h2 className="font-semibold mb-3">{title}</h2>
    {rows.length ? <ul className="space-y-1.5 text-sm">{rows.map(r => <li key={r.name} className="flex justify-between"><span>{r.name}</span><span className="font-semibold">{r.n}</span></li>)}</ul> : <p className="text-sm text-muted">No data yet.</p>}</section>
)

export default function FunnelPage() {
  const [days, setDays] = useState(30)
  const [d, setD] = useState<any | null>(null)
  const [err, setErr] = useState('')
  useEffect(() => { setD(null); createClient().rpc('admin_funnel', { p_days: days }).then(({ data, error }: any) => error ? setErr(error.message) : setD(data)) }, [days])
  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-3xl sm:text-4xl font-semibold">Growth funnel</h1><p className="text-muted mt-1">New people in the period, and how far they got.</p></div>
        <select value={days} onChange={e => setDays(Number(e.target.value))} className="border border-line rounded-xl px-3 py-2 bg-surface text-sm" aria-label="Period">{[7, 30, 90, 365].map(n => <option key={n} value={n}>Last {n} days</option>)}</select>
      </div>
      {err && <p role="alert" className="text-sm text-red-700">Could not load: {err}. Run database/v10-2.sql first.</p>}
      {!d && !err && <p className="text-sm text-muted">Loading…</p>}
      {d && <>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Tile l="Website leads" v={d.leads} n={`${d.leads_joined} signed up`} />
          <Tile l="Bookings" v={d.bookings} n={`${d.completed} finished, ${d.cancelled} cancelled`} />
          <Tile l="Plus members" v={d.plus_members} n={`${pct(d.plus_members, d.families_total)} of families`} />
          <Tile l="Spotlight sales" v={`$${(d.spotlight_cents / 100).toFixed(0)}`} n={`${d.waiting} on waitlists`} />
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          <Funnel title="Families" steps={[['Signed up', d.family_signups], ['Added phone and address', d.family_with_address], ['Looked at a Pro', d.family_viewed_pro], ['Asked to book', d.family_requested], ['Finished a visit', d.family_completed], ['Booked again', d.family_rebooked]]} />
          <Funnel title="Pros" steps={[['Signed up', d.pro_signups], ['Added services', d.pro_with_services], ['Approved and live', d.pro_live], ['Got a booking', d.pro_first_booking]]} />
        </div>
        <div className="grid md:grid-cols-3 gap-4">
          <Top title="Top services" rows={d.top_services || []} />
          <Top title="Top ZIP codes" rows={d.top_zips || []} />
          <section className="bg-surface border border-line rounded-3xl p-5"><h2 className="font-semibold mb-3">Partner offers</h2><p className="text-sm">{d.partner_views} views · {d.partner_clicks} clicks</p><p className="text-xs text-muted mt-1">{pct(d.partner_clicks, d.partner_views)} click rate. Useful when you pitch sponsors.</p></section>
        </div>
      </>}
    </div>
  )
}
