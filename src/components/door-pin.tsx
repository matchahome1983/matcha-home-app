'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
/** Family only. The Pro says this code at the door, so you know it is the right person. */
export default function DoorPin({ bookingId }: { bookingId: string }) {
  const [pin, setPin] = useState<string | null>(null)
  useEffect(() => { createClient().from('booking_pins').select('pin').eq('booking_id', bookingId).maybeSingle().then(({ data }) => setPin(data?.pin ?? null)) }, [bookingId])
  if (!pin) return null
  return (
    <div className="bg-sage-soft rounded-2xl p-4 my-4">
      <p className="text-sm text-muted">Door code for this visit</p>
      <p className="text-3xl font-semibold tracking-widest">{pin}</p>
      <p className="text-sm text-muted mt-1">Your Pro will say this code when they arrive. If they cannot, do not open the door and message us.</p>
    </div>
  )
}
