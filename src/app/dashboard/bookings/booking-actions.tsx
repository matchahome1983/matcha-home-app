// src/app/dashboard/bookings/booking-actions.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function BookingActions({
  bookingId,
  status,
}: {
  bookingId: string
  status?: string
}) {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  async function updateStatus(newStatus: string) {
    setLoading(true)
    await supabase
      .from('bookings')
      .update({ status: newStatus })
      .eq('id', bookingId)
    setLoading(false)
    router.refresh()
  }

  if (status === 'pending') {
    return (
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => updateStatus('confirmed')}
          disabled={loading}
          className="bg-matcha hover:opacity-95 text-matcha-foreground px-4 h-9 rounded-full text-xs font-semibold disabled:opacity-50 transition"
        >
          Confirm
        </button>
        <button
          type="button"
          onClick={() => updateStatus('cancelled')}
          disabled={loading}
          className="border border-red-200 text-red-700 hover:bg-red-50 px-3.5 h-9 rounded-full text-xs font-semibold disabled:opacity-50 transition"
        >
          Decline
        </button>
      </div>
    )
  }

  if (status === 'confirmed') {
    return (
      <button
        type="button"
        onClick={() => updateStatus('completed')}
        disabled={loading}
        className="bg-matcha hover:opacity-95 text-matcha-foreground px-4 h-9 rounded-full text-xs font-semibold disabled:opacity-50 transition"
      >
        Mark complete
      </button>
    )
  }

  return null
}