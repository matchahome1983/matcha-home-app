'use client'

// "How was your visit?" nudge on the family dashboard for visits finished in the last 14 days with no review yet.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { getPeople } from '@/lib/people'
import { dayLabel, ymdInTz } from '@/lib/scheduling'

export default function ReviewPrompt() {
  const [items, setItems] = useState<{ id: string; name: string; when: string }[]>([])
  useEffect(() => {
    const sb = createClient()
    ;(async () => {
      const { data, error } = await sb.rpc('my_review_prompts')
      if (error || !data?.length) return
      const names = await getPeople(sb, data.map((r: any) => r.pro_id))
      const today = ymdInTz(Date.now())
      setItems(data.map((r: any) => ({ id: r.booking_id, name: names[r.pro_id]?.full_name || 'your Pro', when: dayLabel(ymdInTz(Date.parse(r.start_time)), today) })))
    })()
  }, [])
  if (!items.length) return null
  return (
    <section aria-label="Leave a review" className="max-w-5xl mx-auto w-full space-y-3">
      {items.map(i => (
        <Link key={i.id} href={`/dashboard/bookings/${i.id}`} className="flex items-center justify-between gap-4 bg-sage-soft border border-line rounded-2xl p-5 hover:shadow-md">
          <span><span className="block font-semibold">How was your visit with {i.name}?</span><span className="block text-sm text-muted">{i.when}. A quick review helps other families and thanks your Pro.</span></span>
          <span className="text-matcha font-semibold shrink-0">Leave a review</span>
        </Link>
      ))}
    </section>
  )
}
