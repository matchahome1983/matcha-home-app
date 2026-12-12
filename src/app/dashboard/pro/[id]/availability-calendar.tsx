'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function AvailableNowBooking({
  proId,
  availableNow,
  approxLat,
  approxLng,
}: {
  proId: string
  availableNow?: boolean
  approxLat?: number | null
  approxLng?: number | null
}) {
  const [eta, setEta] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    if (!availableNow) return

    if (!approxLat || !approxLng) {
      setEta('~25 min')
      return
    }

    if (!navigator.geolocation) {
      setEta('~25 min')
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const miles = haversine(
          pos.coords.latitude,
          pos.coords.longitude,
          approxLat,
          approxLng
        )
        const minutes = Math.round(miles * 2.5 + 15)
        setEta(`~${minutes} min`)
      },
      () => setEta('~25 min'),
      { timeout: 8000 }
    )
  }, [availableNow, approxLat, approxLng])

  function haversine(lat1: number, lon1: number, lat2: number, lon2: number) {
    const R = 3958.8
    const dLat = ((lat2 - lat1) * Math.PI) / 180
    const dLon = ((lon2 - lon1) * Math.PI) / 180
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos((lat1 * Math.PI) / 180) *
        Math.cos((lat2 * Math.PI) / 180) *
        Math.sin(dLon / 2) ** 2
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  }

  async function bookNow() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    const start = new Date(Date.now() + 20 * 60 * 1000)

    const { error } = await supabase.from('bookings').insert({
      client_id: user.id,
      pro_id: proId,
      status: 'pending',
      start_time: start.toISOString(),
      notes: 'Book Now — Available Now',
      is_instant: true,
    })

    setLoading(false)
    if (error) {
      alert(error.message)
      return
    }
    router.push('/dashboard/bookings')
  }

  if (!availableNow) return null

  return (
    <div className="bg-green-50 border border-green-200 rounded-2xl p-5 mb-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="font-semibold text-green-800">Available Now</p>
          <p className="text-sm text-green-700">Est. arrival {eta || 'calculating…'}</p>
        </div>
        <button
          onClick={bookNow}
          disabled={loading}
          className="bg-[#5c7d4e] text-white px-6 py-3 rounded-xl font-medium disabled:opacity-50"
        >
          {loading ? 'Booking…' : 'Book Now'}
        </button>
      </div>
    </div>
  )
}