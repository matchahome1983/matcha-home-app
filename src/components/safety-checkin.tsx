'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
/** Pro view: shows "I'm OK" when a safety check-in is waiting on a long visit. */
export default function SafetyCheckin({ bookingId }: { bookingId: string }) {
  const supabase = createClient(); const [open, setOpen] = useState(false)
  useEffect(() => { supabase.from('safety_checkins').select('id').eq('booking_id', bookingId).is('answered_at', null).limit(1).then(({ data }) => setOpen(!!data?.length)) }, [bookingId]) // eslint-disable-line
  if (!open) return null
  return (
    <div className="bg-amber-50 text-amber-900 rounded-2xl p-4 my-4">
      <p className="font-semibold">Quick check-in: all good?</p>
      <button onClick={async () => { await supabase.rpc('safety_checkin_ok', { p_booking: bookingId }); setOpen(false) }} className="mt-2 bg-matcha text-matcha-foreground rounded-full px-5 py-2 text-sm font-semibold">I am OK</button>
    </div>
  )
}
