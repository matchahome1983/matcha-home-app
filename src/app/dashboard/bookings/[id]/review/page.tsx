'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter, useParams } from 'next/navigation'
import { useToast } from '@/components/toast'

export default function ReviewPage() {
  const { toast } = useToast()
  const { id } = useParams()
  const router = useRouter()
  const supabase = createClient()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { error } = await supabase.from('reviews').insert({
      booking_id: id,
      reviewer_id: user.id,
      rating,
      comment: comment.trim() || null
    })

    setLoading(false)
    if (error) toast(error.message, 'error')
    else {
      toast('Thanks for the review!', 'success')
      router.push('/dashboard/bookings')
    }
  }

  return (
    <div className="max-w-md mx-auto bg-surface p-6 rounded-2xl border">
      <h1 className="text-xl font-semibold mb-4">Leave a review</h1>
      <div className="flex gap-2 mb-4">
        {[1, 2, 3, 4, 5].map(n => (
          <button key={n} onClick={() => setRating(n)} className={`text-2xl ${n <= rating ? 'text-yellow-400' : 'text-gray-300'}`}>★</button>
        ))}
      </div>
      <textarea
        value={comment}
        onChange={e => setComment(e.target.value)}
        placeholder="How did it go?"
        className="w-full border rounded-xl p-3 mb-4"
        rows={4}
      />
      <button onClick={submit} disabled={loading} className="w-full bg-matcha text-matcha-foreground py-3 rounded-xl">
        {loading ? 'Submitting…' : 'Submit review'}
      </button>
    </div>
  )
}