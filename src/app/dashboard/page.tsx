'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import AvailableNowToggle from '@/components/available-now-toggle'

export default function DashboardPage() {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [availableNow, setAvailableNow] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()

      setProfile(profileData)

      if (profileData?.role === 'client' || !profileData?.role) {
        const { data } = await supabase
          .from('profiles')
          .select('id, full_name, city, hourly_rate, avatar_url, available_now')
          .eq('role', 'pro')
          .eq('available_now', true)
          .limit(6)
        setAvailableNow(data || [])
      }

      setLoading(false)
    }
    load()
  }, [router])

  if (loading) return <div className="p-8">Loading…</div>
  if (!profile) return null

  const isPro = profile.role === 'pro'

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">
          Welcome{profile.full_name ? `, ${profile.full_name.split(' ')[0]}` : ''}
        </h1>
        <p className="text-gray-600 mt-1">
          {isPro ? 'Manage your availability and incoming requests.' : 'Find trusted help for your home.'}
        </p>
      </div>

      {isPro && (
        <div className="bg-white rounded-2xl p-6 border border-[#f0ebe3] mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h2 className="font-semibold">Available Now</h2>
              <p className="text-sm text-gray-500">
                Turn this on when you’re ready to accept instant bookings.
              </p>
            </div>
            <AvailableNowToggle
              initialValue={!!profile.available_now}
              proId={profile.id}
            />
          </div>
        </div>
      )}

      {!isPro && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-lg">Available now</h2>
            <Link href="/dashboard/search?now=1" className="text-sm text-[#5c7d4e] hover:underline">
              View all
            </Link>
          </div>

          {availableNow.length === 0 ? (
            <p className="text-gray-500 mb-8">No Pros are available right now.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-4 mb-8">
              {availableNow.map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/pro/${p.id}`}
                  className="bg-white border border-[#f0ebe3] rounded-2xl p-4 hover:border-[#5c7d4e] transition"
                >
                  <p className="font-medium">{p.full_name}</p>
                  <p className="text-sm text-gray-500">{p.city || 'Local'}</p>
                  {p.hourly_rate && (
                    <p className="text-sm text-[#5c7d4e] mt-1">${p.hourly_rate}/hr</p>
                  )}
                </Link>
              ))}
            </div>
          )}

          <Link
            href="/dashboard/search"
            className="inline-block bg-[#5c7d4e] text-white px-6 py-3 rounded-xl font-medium"
          >
            Find Pros
          </Link>
        </>
      )}

      {isPro && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Link href="/dashboard/requests" className="bg-white border rounded-2xl p-5 hover:border-[#5c7d4e]">
            <h3 className="font-medium">Requests</h3>
            <p className="text-sm text-gray-500 mt-1">View and respond to booking requests</p>
          </Link>
          <Link href="/dashboard/availability" className="bg-white border rounded-2xl p-5 hover:border-[#5c7d4e]">
            <h3 className="font-medium">Availability</h3>
            <p className="text-sm text-gray-500 mt-1">Set your regular hours</p>
          </Link>
          <Link href="/dashboard/earnings" className="bg-white border rounded-2xl p-5 hover:border-[#5c7d4e]">
            <h3 className="font-medium">Earnings</h3>
            <p className="text-sm text-gray-500 mt-1">See completed jobs</p>
          </Link>
          <Link href="/dashboard/profile" className="bg-white border rounded-2xl p-5 hover:border-[#5c7d4e]">
            <h3 className="font-medium">Profile</h3>
            <p className="text-sm text-gray-500 mt-1">Edit your info and rate</p>
          </Link>
        </div>
      )}
    </div>
  )
}