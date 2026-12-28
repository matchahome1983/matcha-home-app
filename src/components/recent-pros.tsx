'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getRecent } from '@/lib/recent'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import ProCard from '@/components/pro-card'

export default function RecentPros() {
  const [cards, setCards] = useState<ProCardData[]>([])
  useEffect(() => {
    const ids = getRecent().slice(0, 6)
    if (!ids.length) return
    loadProCards(createClient(), { ids }).then(r => setCards(ids.map(i => r.find(c => c.id === i)).filter(Boolean) as ProCardData[]))
  }, [])
  if (!cards.length) return null
  return (
    <section aria-label="Recently viewed">
      <h2 className="text-2xl font-semibold mb-4">Pick up where you left off</h2>
      <div className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0 pb-2">{cards.map(c => <ProCard key={c.id} c={c} className="w-[285px] shrink-0" />)}</div>
    </section>
  )
}
