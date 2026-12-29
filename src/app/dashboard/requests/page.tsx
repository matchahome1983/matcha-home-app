'use client'

import ClientTrust from '@/components/client-trust'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import { useToast } from '@/components/toast'
import { getPeople } from '@/lib/people'

export default function RequestsPage() {
  const { toast, confirm } = useToast()
  const supabase = createClient()
  const [user, setUser] = useState<any>(null)
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  useEffect(() => {
    if (!user) return
    load()
  }, [user])

  async function load() {
    setLoading(true)
    const { data } = await supabase
      .from('bookings')
      .select(`
        id, status, notes, family_notes, start_time, created_at, client_id
      `)
      .eq('pro_id', user.id)
      .in('status', ['pending', 'confirmed'])
      .order('created_at', { ascending: false })

    const people = await getPeople(supabase, (data || []).map((r: any) => r.client_id))
    setRequests((data || []).map((r: any) => ({ ...r, profiles: people[r.client_id] || null })))
    setLoading(false)
  }

  async function checkConflict(startTime: string) {
    if (!startTime) return false
    const start = new Date(startTime)
    const end = new Date(start.getTime() + 3 * 60 * 60 * 1000) // 3-hour window

    const { data } = await supabase
      .from('bookings')
      .select('id')
      .eq('pro_id', user.id)
      .eq('status', 'confirmed')
      .gte('start_time', start.toISOString())
      .lte('start_time', end.toISOString())

    return (data?.length || 0) > 0
  }

  async function updateStatus(bookingId: string, status: 'confirmed' | 'declined' | 'cancelled', startTime?: string) {
    if (status === 'confirmed' && startTime) {
      const hasConflict = await checkConflict(startTime)
      if (hasConflict) {
        const ok = await confirm('This overlaps another confirmed booking. Confirm anyway?', { yes: 'Confirm anyway' })
        if (!ok) return
      }
    }

    const { error } = await supabase
      .from('bookings')
      .update({ status })
      .eq('id', bookingId)
      .eq('pro_id', user.id)

    if (error) {
      toast(error.message, 'error')
      return
    }

    const booking = requests.find((r) => r.id === bookingId)
    if (booking) {
      await supabase.from('messages').insert({
        sender_id: user.id,
        receiver_id: booking.client_id,
        booking_id: bookingId,
        content: `Booking ${status}.`
      })
      await supabase.from('notifications').insert({
        user_id: booking.client_id,
        title: status === 'confirmed' ? 'Your booking is confirmed' : 'Your booking request was declined',
        body: 'Tap to see the details.',
        link: `/dashboard/bookings/${bookingId}`,
      })
    }

    load()
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Requests</h1>
      {requests.length === 0 && <p className="text-muted">No pending requests.</p>}

      {requests.map((r) => (
        <div key={r.id} className="bg-surface border rounded-2xl p-5 mb-4">
          <div className="flex justify-between items-start">
            <div>
              <p className="font-medium">{r.profiles?.full_name || 'Client'}</p>
              <ClientTrust clientId={r.client_id} />
              <p className="text-sm text-muted">
                {r.start_time ? new Date(r.start_time).toLocaleString() : 'Time TBD'}
              </p>
              {r.notes && <p className="text-sm mt-2">Notes: {r.notes}</p>}
              {r.family_notes && <p className="text-sm text-muted">Family: {r.family_notes}</p>}
              <Link href={`/dashboard/bookings/${r.id}`} className="text-sm text-matcha mt-2 inline-block">Details and safety</Link>
            </div>
            <span className="text-xs px-2 py-1 rounded-full bg-surface-subtle">{r.status}</span>
          </div>

          {r.status === 'pending' && (
            <div className="flex gap-3 mt-4">
              <button
                onClick={() => updateStatus(r.id, 'confirmed', r.start_time)}
                className="bg-matcha text-matcha-foreground px-4 py-2 rounded-xl text-sm"
              >
                Confirm
              </button>
              <button
                onClick={() => updateStatus(r.id, 'declined')}
                className="border border-red-300 text-red-600 px-4 py-2 rounded-xl text-sm"
              >
                Decline
              </button>
            </div>
          )}

          <Link
            href={`/dashboard/messages?with=${r.client_id}`}
            className="inline-block mt-3 text-sm text-matcha"
          >
            Message client
          </Link>
        </div>
      ))}
    </div>
  )
}