import Link from 'next/link'
import { requireAdmin } from '@/lib/admin'

const LINKS: [string, string, string][] = [
  ['/dashboard/admin/launch', 'Launch check', 'Is everything set before you invite real people?'],
  ['/dashboard/admin/metrics', 'Business metrics', 'Revenue, subscribers, churn, rebook rate'],
  ['/dashboard/admin/health', 'System health', 'Are the automatic jobs running? What is waiting on you?'],
  ['/dashboard/admin/errors', 'App errors', 'Problems people hit in the app, newest first'],
  ['/dashboard/admin/funnel', 'Growth funnel', 'Sign-ups to bookings, top services and ZIP codes, revenue'],
  ['/dashboard/admin/promotions', 'Promotions', 'Partner offers shown to Lite families, and free Spotlights for Pros'],
  ['/dashboard/admin/pro-queue', 'Pro approvals', 'Review IDs and background checks, approve Pros, set expiry dates'],
  ['/dashboard/admin/pipeline', 'Pro pipeline', 'Where each Pro is on the way to going live'],
  ['/dashboard/admin/leads', 'Leads', 'People who left their details on the website'],
  ['/dashboard/admin/campaigns', 'Email campaigns', 'Send marketing email to a group'],
  ['/dashboard/admin/reports', 'Reports', 'Safety and conduct reports'],
  ['/dashboard/admin/users', 'Users', 'Everyone on the platform'],
]
export default async function AdminTools() {
  await requireAdmin()
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-3xl sm:text-4xl font-semibold">Admin tools</h1>
      <ul className="space-y-3">{LINKS.map(([h, t, n]) => (
        <li key={h}><Link href={h} className="block bg-surface border border-line rounded-2xl p-4 hover:bg-surface-subtle"><p className="font-semibold">{t}</p><p className="text-sm text-muted">{n}</p></Link></li>
      ))}</ul>
    </div>
  )
}
