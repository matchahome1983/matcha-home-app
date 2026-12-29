'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const Stat = ({ label, value, note }: { label: string; value: React.ReactNode; note?: string }) => (
  <div className="bg-surface border border-line rounded-3xl p-5"><p className="text-sm text-muted">{label}</p><p className="text-3xl font-semibold mt-1">{value}</p>{note && <p className="text-xs text-muted mt-1">{note}</p>}</div>
)

export default function InsightsPage() {
  const [d, setD] = useState<any | null | false>(null)
  const [c, setC] = useState<any | null>(null)
  useEffect(() => { createClient().rpc('pro_insights').then(({ data, error }: any) => setD(error ? false : data?.[0] || {})); createClient().rpc('pro_career_stats').then(({ data }: any) => setC(data?.[0] || null)) }, [])
  if (d === null) return <p className="text-sm text-muted">Loading…</p>
  if (d === false) return <p className="text-sm text-muted">Insights are not available yet.</p>
  const views = d.views_30d || 0, asks = d.requests_30d || 0
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header><h1 className="text-3xl sm:text-4xl font-semibold">Your insights</h1><p className="text-muted mt-1">How families are finding and choosing you. Last 30 days.</p></header>
      <div className="grid sm:grid-cols-2 gap-4">
        <Stat label="Profile views" value={views} note={`${d.views_7d || 0} in the last 7 days`} />
        <Stat label="Booking requests" value={asks} note={views ? `${Math.round((asks / views) * 100)}% of viewers asked to book` : undefined} />
        <Stat label="Visits finished" value={d.completed_30d || 0} />
        <Stat label="Families who rebooked" value={d.repeat_families || 0} note="All time" />
        <Stat label="Average rating" value={d.avg_rating ? `${Number(d.avg_rating).toFixed(1)} ★` : '—'} note={`${d.review_count || 0} reviews`} />
        <Stat label="Reviews to reply to" value={d.unreplied || 0} note="A short thank-you builds trust" />
      </div>
      {c && (() => {
        const A: [string, string, boolean][] = [
          ['First finished visit', 'Your first family is on the books', c.completed_total >= 1],
          ['10 visits', `${Math.min(c.completed_total, 10)}/10 finished visits`, c.completed_total >= 10],
          ['50 visits', `${Math.min(c.completed_total, 50)}/50 finished visits`, c.completed_total >= 50],
          ['Five-star run', `${Math.min(c.five_star, 5)}/5 five-star reviews`, c.five_star >= 5],
          ['Families come back', `${Math.min(c.repeat_families, 3)}/3 families booked you again`, c.repeat_families >= 3],
          ['Thoughtful replier', `${Math.min(c.replies, 3)}/3 review replies`, c.replies >= 3],
        ]
        return (
          <section className="bg-surface border border-line rounded-3xl p-5"><h2 className="font-semibold mb-3">Achievements</h2>
            <ul className="grid sm:grid-cols-2 gap-3">{A.map(([t, n, ok]) => <li key={t} className={`rounded-2xl p-4 border ${ok ? 'bg-sage-soft border-matcha/30' : 'border-line opacity-80'}`}><p className="font-semibold text-sm">{ok ? '🏅 ' : '○ '}{t}</p><p className="text-xs text-muted mt-0.5">{n}</p></li>)}</ul></section>
        )
      })()}
      <div className="bg-sage-soft rounded-3xl p-5 space-y-2 text-sm">
        <p className="font-semibold">Ways to get more bookings</p>
        <ul className="list-disc pl-5 space-y-1">
          <li>Add a clear, smiling photo and a short bio.</li>
          <li>Keep your weekly hours current. Families book open times.</li>
          <li>Reply to reviews. <Link href="/dashboard/pro/reviews" className="underline font-medium">Open reviews</Link></li>
          <li>Want more eyes on you? <Link href="/dashboard/spotlight" className="underline font-medium">Try Spotlight</Link>.</li>
        </ul>
      </div>
    </div>
  )
}
