'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

type L = [string, string, string]
const FAMILY: L[] = [
  ['/dashboard/family-profile', 'Family profile', 'Emergency contact, kids, pets, allergies, routines and house notes'],
  ['/dashboard/ledger', 'Ledger', 'Every visit and what you owe or earned'],
  ['/dashboard/settings/notifications', 'Notifications', 'Quiet hours and email choices'],
  ['/dashboard/settings/promo', 'Promo code', 'Redeem a code for free Plus days'],
]
const PRO: L[] = [
  ['/dashboard/pro/onboarding', 'Get verified', 'Upload your ID and background check'],
  ['/dashboard/pro/settings', 'Availability settings', 'Minimum notice, buffer, travel, time off and calendar link'],
  ['/dashboard/pro/addons', 'Add-ons', 'Extras families can add to a visit, and their prices'],
  ['/dashboard/pro/report', 'Yearly report', 'Your earnings with a CSV download'],
  ['/dashboard/ledger', 'Ledger', 'Every visit and what you earned'],
  ['/dashboard/settings/notifications', 'Notifications', 'Quiet hours and email choices'],
]
export default function MorePage() {
  const [role, setRole] = useState<string | null>(null)
  useEffect(() => {
    const s = createClient()
    s.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await s.from('profiles').select('role').eq('id', user.id).single()
      setRole(data?.role || 'client')
    })
  }, [])
  if (!role) return <p className="text-sm text-muted">Loading…</p>
  const list = role === 'pro' ? PRO : FAMILY
  return (
    <div className="max-w-2xl space-y-5">
      <h1 className="text-3xl sm:text-4xl font-semibold">More</h1>
      <ul className="space-y-3">
        {list.map(([href, title, note]) => (
          <li key={href}><Link href={href} className="block bg-surface border border-line rounded-2xl p-4 hover:bg-surface-subtle"><p className="font-semibold">{title}</p><p className="text-sm text-muted">{note}</p></Link></li>
        ))}
      </ul>
    </div>
  )
}
