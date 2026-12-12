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
    const { data, error } = await supabase
      .from('bookings')
      .select('id, status, notes, family_notes, start_time, created_at, pro_id')
      .eq('client_id', user.id)
      .order('created_at', { ascending: false })

    if (error) console.error(error)

    // Optional: fetch pro names
    if (data && data.length) {
      const proIds = [...new Set(data.map(b => b.pro_id))]
      const { data: pros } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', proIds)

      const proMap = Object.fromEntries((pros || []).map(p => [p.id, p.full_name]))
      setBookings(data.map(b => ({ ...b, pro_name: proMap[b.pro_id] || 'Pro' })))
    } else {
      setBookings(data || [])
    }

    setLoading(false)
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">My Bookings</h1>
      {bookings.length === 0 && <p className="text-muted">No bookings yet.</p>}

      {bookings.map((b) => (
        <div key={b.id} className="bg-surface border rounded-2xl p-5 mb-4">
          <div className="flex justify-between">
            <div>
              <p className="font-medium">{b.pro_name || 'Pro'}</p>
              <p className="text-sm text-muted">
                {b.start_time ? new Date(b.start_time).toLocaleString() : 'Time TBD'}
              </p>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-surface-subtle">{b.status}</span>
          </div>
          <div className="flex gap-4 mt-3">
            <Link href={`/dashboard/messages?with=${b.pro_id}`} className="text-sm text-matcha">Message</Link>
            <Link href={`/dashboard/bookings/${b.id}`} className="text-sm text-matcha">Details and safety</Link>
          </div>
        </div>
      ))}
    </div>
  )
}