'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

const STATUS_STEPS = ['pending', 'confirmed', 'on_my_way', 'arrived', 'finished']

export default function BookingsPage() {
  const [bookings, setBookings] = useState<any[]>([])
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

      const { data } = await supabase
        .from('bookings')
        .select(`
          id, status, start_time, notes, family_notes, created_at,
          profiles!pro_id (id, full_name, avatar_url)
        `)
        .eq('client_id', user.id)
        .order('start_time', { ascending: false })

      setBookings(data || [])
      setLoading(false)
    }
    load()
  }, [router])

  function statusIndex(status: string) {
    return STATUS_STEPS.indexOf(status)
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Loading bookings…</div>

  return (
    <div className="max-w-3xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">My Bookings</h1>

      {bookings.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
          <p className="text-gray-500 mb-4">No bookings yet.</p>
          <Link href="/dashboard/search" className="text-[#5c7d4e] font-medium hover:underline">
            Find a Pro
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map(b => {
            const step = statusIndex(b.status)
            const pro = b.profiles
            return (
              <div key={b.id} className="bg-white border border-gray-200 rounded-2xl p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-semibold">{pro?.full_name || 'Pro'}</p>
                    <p className="text-sm text-gray-600 mt-1">
                      {new Date(b.start_time).toLocaleString()}
                    </p>
                    {b.notes && <p className="text-sm text-gray-500 mt-1">{b.notes}</p>}
                    {b.family_notes && (
                      <p className="text-sm text-gray-500 mt-1 italic">Family notes: {b.family_notes}</p>
                    )}
                  </div>
                  <span className="text-xs font-medium px-3 py-1 rounded-full bg-gray-100 text-gray-700 capitalize">
                    {b.status.replace('_', ' ')}
                  </span>
                </div>

                <div className="mt-4 flex items-center gap-1 text-xs">
                  {STATUS_STEPS.map((s, i) => (
                    <div key={s} className="flex items-center">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center ${
                        i <= step ? 'bg-[#5c7d4e] text-white' : 'bg-gray-200 text-gray-400'
                      }`}>
                        {i + 1}
                      </div>
                      {i < STATUS_STEPS.length - 1 && (
                        <div className={`w-8 h-0.5 ${i < step ? 'bg-[#5c7d4e]' : 'bg-gray-200'}`} />
                      )}
                    </div>
                  ))}
                </div>

                <div className="mt-4 flex gap-3">
                  <Link
                    href={`/dashboard/pro/${pro?.id}`}
                    className="text-sm text-[#5c7d4e] font-medium hover:underline"
                  >
                    View Pro
                  </Link>
                  {b.status === 'finished' && (
                    <Link
                      href={`/dashboard/bookings/${b.id}/review`}
                      className="text-sm text-[#5c7d4e] font-medium hover:underline"
                    >
                      Leave review
                    </Link>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}