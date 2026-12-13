'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function ReviewForm({ bookingId, proId }: { bookingId: string; proId: string }) {
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('reviews').insert({
      booking_id: bookingId,
      pro_id: proId,
      client_id: user.id,
      rating,
      comment,
    })

    setLoading(false)
    if (!error) {
      setDone(true)
      setTimeout(() => router.push('/dashboard/bookings'), 1500)
    }
  }

  if (done) {
    return <p className="text-green-700 text-sm">Review submitted. Thank you!</p>
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-3">
      <div>
        <label className="block text-sm font-medium mb-1">Rating</label>
        <select
          value={rating}
          onChange={e => setRating(Number(e.target.value))}
          className="border border-gray-300 rounded-xl px-3 py-2 text-sm"
        >
          {[5,4,3,2,1].map(n => (
            <option key={n} value={n}>{n} star{n !== 1 ? 's' : ''}</option>
          ))}
        </select>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">Comment (optional)</label>
        <textarea
          value={comment}
          onChange={e => setComment(e.target.value)}
          rows={3}
          className="w-full border border-gray-300 rounded-xl px-3 py-2 text-sm"
          placeholder="How did it go?"
        />
      </div>
      <button
        type="submit"
        disabled={loading}
        className="bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
      >
        {loading ? 'Submitting…' : 'Submit review'}
      </button>
    </form>
  )
}