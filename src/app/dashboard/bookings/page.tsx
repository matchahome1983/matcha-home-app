'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function BookingsPage() {
  const [user, setUser] = useState<any>(null)
  const [bookings, setBookings] = useState<any[]>([])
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

      const { data, error } = await supabase
        .from('bookings')
        .select('id, status, notes, family_notes, start_time, created_at, pro_id')
        .eq('client_id', user.id)
        .order('created_at', { ascending: false })

      if (error) console.error(error)

      if (data && data.length) {
        const proIds = [...new Set(data.map((b: any) => b.pro_id))]
        const { data: pros } = await supabase
          .from('profiles')
          .select('id, full_name')
          .in('id', proIds)

        const proMap = Object.fromEntries((pros || []).map(p => [p.id, p.full_name]))
        setBookings(data.map((b: any) => ({ ...b, pro_name: proMap[b.pro_id] || 'Pro' })))
      } else {
        setBookings(data || [])
      }

      setLoading(false)
    }
    load()
  }, [])

  async function cancel(id: string) {
    if (!user) return
    const supabase = createClient()
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id).eq('client_id', user.id)
    // reload
    window.location.reload()
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">My Bookings</h1>
      {bookings.length === 0 && <p className="text-gray-500">No bookings yet.</p>}

      {bookings.map((b) => (
        <div key={b.id} className="bg-white border rounded-2xl p-5 mb-4">
          <div className="flex justify-between">
            <div>
              <p className="font-medium">{b.pro_name || 'Pro'}</p>
              <p className="text-sm text-gray-500">
                {b.start_time ? new Date(b.start_time).toLocaleString() : 'Time TBD'}
              </p>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-gray-100">{b.status}</span>
          </div>
          <div className="flex gap-4 mt-4 text-sm">
            <Link href={`/dashboard/messages?with=${b.pro_id}`} className="text-[#5c7d4e] font-medium">
              Message
            </Link>
            {b.status === 'pending' && (
              <button onClick={() => cancel(b.id)} className="text-red-600">Cancel</button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}