'use client'

// A clearly labelled partner offer, shown to Lite families only and only when you have added one in Admin > Promotions.
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { SAMPLE_PARTNER, useSamplePreview } from '@/lib/sample-preview'

type Slot = { id: string; sponsor_name: string; title: string; body: string | null; cta: string; link_url: string; image_url: string | null }

// suppress: true for Plus members (they never see real offers). A sample can still show when previewing.
export default function PartnerCard({ placement, className = '', suppress = false }: { placement: 'home' | 'search'; className?: string; suppress?: boolean }) {
  const [slot, setSlot] = useState<Slot | null>(null)
  const preview = useSamplePreview()
  useEffect(() => {
    if (suppress) return
    createClient().rpc('partner_slot_for_me', { p_placement: placement }).then(({ data }: any) => { if (data?.length) setSlot(data[0]) })
  }, [placement, suppress])
  const real = suppress ? null : slot
  const isSample = !real
  const shown: Slot | null = real ?? (preview ? SAMPLE_PARTNER : null)
  if (!shown) return null
  return (
    <aside aria-label="Sponsored" className={`bg-surface border border-line rounded-3xl overflow-hidden flex flex-col sm:flex-row ${className}`}>
      {shown.image_url ? <img src={shown.image_url} alt="" loading="lazy" className="sm:w-48 h-36 sm:h-auto object-cover" />
        : isSample ? <div aria-hidden className="sm:w-48 h-28 sm:h-auto bg-sage-soft flex items-center justify-center text-sm font-semibold text-matcha">Your image</div> : null}
      <div className="p-5 flex-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">Sponsored · {shown.sponsor_name}</p>
        <p className="font-semibold text-lg mt-1">{shown.title}</p>
        {shown.body && <p className="text-sm text-muted mt-1">{shown.body}</p>}
        <a href={shown.link_url} target="_blank" rel="noopener noreferrer sponsored" onClick={e => { if (isSample) { e.preventDefault(); return } createClient().rpc('partner_slot_click', { p_id: shown.id }) }}
          className="inline-block mt-3 text-sm font-semibold text-matcha hover:underline">{shown.cta} →</a>
        <p className="text-[11px] text-muted mt-2">Plus members do not see ads.{isSample ? ' Sample preview: only you can see this.' : ''}</p>
      </div>
    </aside>
  )
}
