'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getPeople } from '@/lib/people'
import Link from 'next/link'

export default function BookingReminder() {
  const supabase = createClient()
  const [upcoming, setUpcoming] = useState<any>(null)

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const soon = new Date()
      soon.setDate(soon.getDate() + 1)

      const { data } = await supabase
        .from('bookings')
        .select('id, start_time, pro_id')
        .eq('client_id', user.id)
        .eq('status', 'confirmed')
        .gte('start_time', new Date().toISOString())
        .lte('start_time', soon.toISOString())
        .order('start_time')
        .limit(1)
        .maybeSingle()

      if (data) { const p = (await getPeople(supabase, [data.pro_id]))[data.pro_id]; setUpcoming({ ...data, profiles: { full_name: p?.full_name } }) } else setUpcoming(null)
    }
    check()
  }, [])

  if (!upcoming) return null

  return (
    <div className="bg-sage-soft border border-matcha rounded-xl p-4 mb-6">
      <p className="font-medium">Upcoming booking</p>
      <p className="text-sm">
        With {upcoming.profiles?.full_name} on {new Date(upcoming.start_time).toLocaleString()}
      </p>
      <Link href="/dashboard/bookings" className="text-sm text-matcha font-medium">
        View booking
      </Link>
    </div>
  )
}