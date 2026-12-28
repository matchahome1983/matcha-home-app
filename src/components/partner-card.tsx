'use client'

// A clearly labelled partner offer, shown to Lite families only and only when you have added one in Admin > Promotions.
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Slot = { id: string; sponsor_name: string; title: string; body: string | null; cta: string; link_url: string; image_url: string | null }

export default function PartnerCard({ placement, className = '' }: { placement: 'home' | 'search'; className?: string }) {
  const [slot, setSlot] = useState<Slot | null>(null)
  useEffect(() => {
    createClient().rpc('partner_slot_for_me', { p_placement: placement }).then(({ data }: any) => { if (data?.length) setSlot(data[0]) })
  }, [placement])
  if (!slot) return null
  return (
    <aside aria-label="Sponsored" className={`bg-surface border border-line rounded-3xl overflow-hidden flex flex-col sm:flex-row ${className}`}>
      {slot.image_url && <img src={slot.image_url} alt="" loading="lazy" className="sm:w-48 h-36 sm:h-auto object-cover" />}
      <div className="p-5 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Sponsored · {slot.sponsor_name}</p>
        <p className="font-semibold text-lg mt-1">{slot.title}</p>
        {slot.body && <p className="text-sm text-muted mt-1">{slot.body}</p>}
        <a href={slot.link_url} target="_blank" rel="noopener noreferrer sponsored" onClick={() => { createClient().rpc('partner_slot_click', { p_id: slot.id }) }}
          className="inline-block mt-3 text-sm font-semibold text-matcha hover:underline">{slot.cta} →</a>
        <p className="text-[11px] text-muted mt-2">Plus members do not see ads.</p>
      </div>
    </aside>
  )
}
