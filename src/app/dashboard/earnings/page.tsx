'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function EarningsPage() {
  const [bookings, setBookings] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (!user) {
        setLoading(false)
        return
      }

      const { data } = await supabase
        .from('bookings')
        .select('id, status, start_time, notes')
        .eq('pro_id', user.id)
        .eq('status', 'completed')
        .order('start_time', { ascending: false })

      setBookings(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const total = bookings.length * 25 // placeholder rate

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold mb-2">Earnings</h1>
      <p className="text-3xl font-bold text-[#5c7d4e] mb-6">${total}</p>
      <p className="text-sm text-gray-500 mb-4">{bookings.length} completed jobs</p>
      {bookings.map(b => (
        <div key={b.id} className="border-b py-3 text-sm">
          {new Date(b.start_time).toLocaleDateString()} — Completed
        </div>
      ))}
    </div>
  )
}