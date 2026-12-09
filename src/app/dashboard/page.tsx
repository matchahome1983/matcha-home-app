'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'

export default function DashboardPage() {
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [availableNow, setAvailableNow] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  useEffect(() => {
    async function load() {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name, city, hourly_rate, avatar_url, available_now')
        .eq('role', 'pro')
        .eq('available_now', true)
        .limit(6)

      if (error) {
        console.error('Profiles error:', error)
      }

      setAvailableNow(data || [])
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-1">Dashboard</h1>
      <p className="text-gray-600 mb-8">Find help or manage your bookings.</p>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-semibold">Available Now</h2>
        <Link href="/dashboard/search" className="text-sm text-[#5c7d4e] font-medium">
          View all
        </Link>
      </div>

      {loading ? (
        <p className="text-gray-500">Loading…</p>
      ) : availableNow.length === 0 ? (
        <p className="text-gray-500">No Pros are available right now.</p>
      ) : (
        <div className="space-y-3">
          {availableNow.map((pro) => (
            <div
              key={pro.id}
              className="bg-white border border-[#f0ebe3] rounded-2xl p-4 flex items-center justify-between hover:border-[#5c7d4e] transition"
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-[#f0f7ed] overflow-hidden flex items-center justify-center text-lg font-medium text-[#5c7d4e]">
                  {pro.avatar_url ? (
                    <Image src={pro.avatar_url} alt="" width={48} height={48} className="object-cover" />
                  ) : (
                    (pro.full_name || 'P')[0]
                  )}
                </div>
                <div>
                  <p className="font-medium">{pro.full_name}</p>
                  <p className="text-sm text-gray-600">{pro.city}</p>
                </div>
              </div>

              <Link
                href={`/dashboard/pro/${pro.id}`}
                className="text-[#5c7d4e] text-sm font-medium whitespace-nowrap"
              >
                Book Now · ~30–45 min
              </Link>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-10">
        <Link
          href="/dashboard/search"
          className="bg-white border border-[#f0ebe3] rounded-2xl p-6 hover:border-[#5c7d4e] transition"
        >
          <p className="font-medium">Find Pros</p>
          <p className="text-sm text-gray-600 mt-1">Browse available help</p>
        </Link>
        <Link
          href="/dashboard/bookings"
          className="bg-white border border-[#f0ebe3] rounded-2xl p-6 hover:border-[#5c7d4e] transition"
        >
          <p className="font-medium">My Bookings</p>
          <p className="text-sm text-gray-600 mt-1">View upcoming</p>
        </Link>
      </div>
    </div>
  )
}