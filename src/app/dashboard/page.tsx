'use client'

import { useEffect, useState } from 'react'
import { useEffectiveRole } from '@/lib/view-as'
import { hasPlus, isHidden } from '@/lib/plans'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'

const FAMILY_LINKS = [
  ['/dashboard/search', 'Find Pros', 'Browse and filter local Pros'],
  ['/dashboard/bundles', 'Bundles', 'One Pro for several tasks'],
  ['/dashboard/bookings', 'My bookings', 'Upcoming and past visits'],
  ['/dashboard/circle', 'Your Circle', 'Book a favorite again'],
  ['/dashboard/messages', 'Messages', 'Chat with your Pros'],
]
const PRO_LINKS = [
  ['/dashboard/requests', 'Requests', 'Answer new booking requests'],
  ['/dashboard/availability', 'Schedule', 'Update your open times'],
  ['/dashboard/earnings', 'Earnings', 'See what you have earned'],
  ['/dashboard/profile', 'My profile', 'Services and rates'],
]

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const isPro = useEffectiveRole(profile) === 'pro'
  const [availableNow, setAvailableNow] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)

      if (user) {
        const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
        setProfile(me)
        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('role', 'pro')
          .eq('available_now', true)
          .limit(6)

        setAvailableNow(hasPlus(me) ? (data || []).filter((p: any) => !isHidden(p)) : [])
      }
      setLoading(false)
    }

    load()
  }, [])

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="h-8 w-48 bg-gray-200 rounded animate-pulse mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1,2,3].map(i => (
            <div key={i} className="h-40 bg-gray-100 rounded-2xl animate-pulse" />
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          Welcome back{user?.user_metadata?.full_name ? `, ${user.user_metadata.full_name.split(' ')[0]}` : ''}
        </h1>
        <p className="text-muted mt-1">{isPro ? 'Here’s your day at a glance.' : 'What do you need help with?'}</p>
      </div>

      {!isPro && <section>
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-semibold text-lg">Available Now</h2>
          <Link href="/dashboard/search" className="text-sm text-matcha hover:underline">
            See all Pros
          </Link>
        </div>

        {availableNow.length === 0 ? (
          <div className="bg-surface border border-line rounded-2xl p-8 text-center text-muted">
            {hasPlus(profile) ? 'No Pros are available right now.' : 'Seeing who is Available Now is part of Plus.'}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {availableNow.map((pro) => (
              <Link
                key={pro.id}
                href={`/dashboard/pro/${pro.id}`}
                className="bg-surface border border-line hover:border-matcha/40 rounded-2xl p-5 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-sage-soft flex items-center justify-center text-lg font-medium text-matcha">
                    {pro.full_name?.[0] || 'P'}
                  </div>
                  <div>
                    <p className="font-semibold">{pro.full_name}</p>
                    <p className="text-sm text-muted">{pro.city || 'Local'}</p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-sm font-medium">${pro.hourly_rate || '–'}/hr</span>
                  <span className="text-xs bg-green-100 text-green-800 px-2 py-1 rounded-full">
                    Available Now
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>}

      <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {(isPro ? PRO_LINKS : FAMILY_LINKS).map(([href, title, text]) => (
          <Link key={href} href={href} className="bg-surface border border-line rounded-2xl p-6 hover:border-matcha/40 transition">
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-muted mt-1">{text}</p>
          </Link>
        ))}
      </section>
    </div>
  )
}