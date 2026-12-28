import { requireAdmin } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'

const usd = (c: number) => '$' + (c / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })

export default async function MetricsPage() {
  await requireAdmin()
  const supabase = await createClient()
  const { data: m, error } = await supabase.rpc('admin_metrics')
  const { data: hist } = await supabase.from('metric_snapshots').select('day, data').order('day', { ascending: false }).limit(60)
  if (error || !m) return <div className="space-y-2"><h1 className="text-3xl font-semibold">Business metrics</h1><p className="text-sm text-red-600">Could not load: {error?.message}. Run database/billing.sql first.</p></div>

  const churn = m.paying_subscribers + m.canceled_30d > 0 ? Math.round((100 * m.canceled_30d) / (m.paying_subscribers + m.canceled_30d)) : 0
  const tiles: [string, string, string][] = [
    ['Monthly recurring revenue', usd(m.mrr_cents), 'Yearly plans counted as 1/12 each month'],
    ['Annual run rate', usd(m.arr_cents), 'MRR x 12'],
    ['Paying subscribers', String(m.paying_subscribers), `${m.trialing} in free trial, ${m.past_due} past due`],
    ['New subscribers (30 days)', String(m.new_subs_30d), ''],
    ['Cancelled (30 days)', String(m.canceled_30d), `About ${churn}% of subscribers`],
    ['Families', String(m.families), `${m.families_booked_90d} booked in the last 90 days`],
    ['Pros', String(m.pros), `${m.pros_live} live and verified, ${m.pros_with_booking_90d} booked in 90 days`],
    ['Bookings (30 days)', String(m.bookings_30d), `${m.completed_30d} completed`],
    ['Rebook rate', m.rebook_rate_pct + '%', 'Families who booked the same Pro 2+ times'],
    ['Late cancels (30 days)', String(m.late_cancels_30d), ''],
  ]
  return (
    <div className="space-y-6">
      <div><h1 className="text-3xl sm:text-4xl font-semibold">Business metrics</h1><p className="text-muted mt-1">The numbers a buyer or investor asks for. A snapshot is saved every night.</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {tiles.map(([label, value, note]) => (
          <div key={label} className="bg-surface border border-line rounded-3xl p-5">
            <p className="text-xs text-muted">{label}</p>
            <p className="text-3xl font-semibold tabular-nums mt-1">{value}</p>
            {note && <p className="text-xs text-muted mt-1">{note}</p>}
          </div>
        ))}
      </div>
      <div className="bg-surface border border-line rounded-3xl p-5 overflow-x-auto" tabIndex={0} role="region" aria-label="Daily history">
        <h2 className="font-semibold mb-3">History</h2>
        <table className="text-sm w-full tabular-nums">
          <thead><tr className="text-left text-muted"><th className="pr-4 py-1">Day</th><th className="pr-4">MRR</th><th className="pr-4">Subscribers</th><th className="pr-4">Families</th><th className="pr-4">Pros</th><th>Bookings (30d)</th></tr></thead>
          <tbody>{(hist || []).map((h: any) => (
            <tr key={h.day} className="border-t border-line"><td className="pr-4 py-1">{h.day}</td><td className="pr-4">{usd(h.data.mrr_cents)}</td><td className="pr-4">{h.data.paying_subscribers}</td><td className="pr-4">{h.data.families}</td><td className="pr-4">{h.data.pros}</td><td>{h.data.bookings_30d}</td></tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  )
}
