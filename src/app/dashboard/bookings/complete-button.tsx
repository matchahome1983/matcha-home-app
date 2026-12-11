// src/app/dashboard/bookings/complete-button.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { CheckCircle2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function CompleteButton({ bookingId }: { bookingId: string }) {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  async function markComplete() {
    setLoading(true)
    await supabase
      .from('bookings')
      .update({ status: 'completed' })
      .eq('id', bookingId)
    router.refresh()
    setLoading(false)
  }

  return (
    <button
      type="button"
      onClick={markComplete}
      disabled={loading}
      className="inline-flex items-center gap-2 mt-3 bg-matcha hover:opacity-95 text-matcha-foreground px-5 h-10 rounded-full text-sm font-semibold disabled:opacity-50 transition"
    >
      <CheckCircle2 className="h-4 w-4" />
      {loading ? 'Saving…' : 'Mark complete'}
    </button>
  )
}