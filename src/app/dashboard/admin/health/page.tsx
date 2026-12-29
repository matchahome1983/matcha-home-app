'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const when = (t: string | null) => t ? new Date(t).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'never'
const Tile = ({ l, v, warn }: { l: string; v: React.ReactNode; warn?: boolean }) => <div className={`border rounded-2xl p-4 ${warn ? 'bg-red-50 border-red-200' : 'bg-surface border-line'}`}><p className="text-xs text-muted">{l}</p><p className="text-2xl font-semibold mt-0.5">{v}</p></div>

export default function HealthPage() {
  const [d, setD] = useState<any | null>(null)
  const [err, setErr] = useState('')
  const load = () => createClient().rpc('admin_health').then(({ data, error }: any) => error ? setErr(error.message) : setD(data))
  useEffect(() => { load() }, [])
  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex items-end justify-between gap-3"><div><h1 className="text-3xl sm:text-4xl font-semibold">System health</h1><p className="text-muted mt-1">Are the automatic jobs running, and is anything waiting on you?</p></div><button onClick={load} className="border border-line rounded-full px-4 py-2 text-sm font-medium">Refresh</button></div>
      {err && <p role="alert" className="text-sm text-red-700">Could not load: {err}. Run database/v10-6.sql first.</p>}
      {!d && !err && <p className="text-sm text-muted">Loading…</p>}
      {d && <>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <Tile l="Pros waiting for approval" v={d.pending_pros} warn={d.pending_pros > 0} />
          <Tile l="Open reports" v={d.open_reports} warn={d.open_reports > 0} />
          <Tile l="Failed emails (7 days)" v={d.failed_sends_7d} warn={d.failed_sends_7d > 0} />
          <Tile l="Leads with no welcome email" v={d.leads_without_welcome} warn={d.leads_without_welcome > 0} />
          <Tile l="Bookings (24 hours)" v={d.bookings_24h} />
          <Tile l="Notifications (24 hours)" v={d.notifications_24h} />
          <Tile l="Phones with alerts on" v={d.push_devices} />
          <Tile l="Requests unanswered 24h+" v={d.requests_waiting_24h ?? 0} warn={(d.requests_waiting_24h ?? 0) > 0} />
          <Tile l="Visits never marked finished" v={d.visits_not_closed ?? 0} warn={(d.visits_not_closed ?? 0) > 0} />
          <Tile l="App errors (24 hours)" v={d.errors_24h ?? 0} warn={(d.errors_24h ?? 0) >= 5} />
          <Tile l="New families / Pros today" v={`${d.new_families_24h ?? 0} / ${d.new_pros_24h ?? 0}`} />
        </div>
        <section className="bg-surface border border-line rounded-3xl p-5">
          <h2 className="font-semibold mb-3">Automatic jobs</h2>
          {d.jobs?.length ? <ul className="divide-y divide-line">{d.jobs.map((j: any) => (
            <li key={j.name} className="py-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <span className="font-medium min-w-48">{j.name}</span>
              <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${j.last_status === 'succeeded' ? 'bg-sage-soft text-matcha' : j.last_status ? 'bg-red-100 text-red-800' : 'bg-surface-subtle text-muted'}`}>{j.last_status || 'no runs yet'}</span>
              <span className="text-muted">last run {when(j.last_run)}</span>
              {j.last_status && j.last_status !== 'succeeded' && j.last_message && <span className="text-red-700 w-full">{j.last_message}</span>}
            </li>))}</ul> : <p className="text-sm text-muted">No scheduled jobs found. If you expect some, check that pg_cron is on in Supabase.</p>}
        </section>
      </>}
    </div>
  )
}
