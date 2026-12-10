'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function CircleFeed() {
  const [recent, setRecent] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data } = await supabase
        .from('bookings')
        .select('created_at, profiles!pro_id(id, full_name, city)')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(15)

      setRecent(data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Pros near you booked recently</h1>
      {recent.length === 0 && <p className="text-gray-500">No recent activity yet.</p>}
      {recent.map((b, i) => (
        <div key={i} className="border-b py-4 flex justify-between items-center">
          <div>
            <p className="font-medium">{b.profiles?.full_name}</p>
            <p className="text-sm text-gray-500">{b.profiles?.city} · completed a job</p>
          </div>
          <Link href={`/dashboard/pro/${b.profiles?.id}`} className="text-sm text-[#5c7d4e]">
            View
          </Link>
        </div>
      ))}
    </div>
  )
}