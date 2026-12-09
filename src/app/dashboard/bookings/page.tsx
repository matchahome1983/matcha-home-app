'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function BookingsPage() {
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [bookings, setBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  useEffect(() => {
    if (!user) return
    load()
  }, [user])

  async function load() {
    const { data } = await supabase
      .from('bookings')
      .select(`
        id, status, notes, family_notes, start_time, created_at,
        profiles!pro_id(id, full_name, avatar_url)
      `)
      .eq('client_id', user.id)
      .order('created_at', { ascending: false })

    setBookings(data || [])
    setLoading(false)
  }

  async function cancel(id: string) {
    await supabase.from('bookings').update({ status: 'cancelled' }).eq('id', id).eq('client_id', user.id)
    load()
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">My Bookings</h1>
      {bookings.length === 0 && <p className="text-gray-500">No bookings yet.</p>}

      {bookings.map((b) => {
        const date = b.start_time ? b.start_time.split('T')[0] : ''
        const time = b.start_time
          ? new Date(b.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          : ''

        return (
          <div key={b.id} className="bg-white border rounded-2xl p-5 mb-4">
            <div className="flex justify-between">
              <div>
                <p className="font-medium">{b.profiles?.full_name || 'Pro'}</p>
                <p className="text-sm text-gray-500">
                  {b.start_time ? new Date(b.start_time).toLocaleString() : 'Time TBD'}
                </p>
              </div>
              <span className={`text-xs px-2 py-1 rounded-full ${
                b.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                b.status === 'pending' ? 'bg-yellow-100 text-yellow-800' : 'bg-gray-100'
              }`}>
                {b.status}
              </span>
            </div>

            <div className="flex gap-4 mt-4 text-sm">
              <Link href={`/dashboard/messages?with=${b.profiles?.id}`} className="text-[#5c7d4e] font-medium">
                Message
              </Link>
              <Link
                href={`/dashboard/pro/${b.profiles?.id}?rebook=1&date=${date}&time=${encodeURIComponent(time)}`}
                className="text-[#5c7d4e] font-medium"
              >
                Book again
              </Link>
              {b.status === 'pending' && (
                <button onClick={() => cancel(b.id)} className="text-red-600">Cancel</button>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}