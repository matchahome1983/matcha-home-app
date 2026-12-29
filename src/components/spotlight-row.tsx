'use client'

// Pros who chose Spotlight. Always labelled Sponsored, only cleared Pros, rotated at random.
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { ProCardData, loadProCards } from '@/lib/pro-data'
import ProCard from '@/components/pro-card'
import SampleGuard from '@/components/sample-guard'
import { samplePro, useSamplePreview } from '@/lib/sample-preview'

export default function SpotlightRow({ filter, title = 'Spotlight Pros' }: { filter?: (c: ProCardData) => boolean; title?: string }) {
  const [cards, setCards] = useState<ProCardData[] | null>(null)
  const preview = useSamplePreview()
  useEffect(() => {
    const sb = createClient()
    ;(async () => {
      const { data } = await sb.rpc('active_spotlights', { p_limit: 6 })
      const ids = (data || []).map((r: any) => r.pro_id)
      if (!ids.length) return setCards([])
      setCards(await loadProCards(sb, { ids }))
    })()
  }, [])
  const list = (cards || []).filter(c => !filter || filter(c)).slice(0, 4)
  const sample = preview && !list.length
  if (!list.length && !sample) return null
  return (
    <section aria-label={title} className="mb-8">
      <div className="flex items-baseline justify-between mb-3"><h2 className="text-xl font-semibold">{title}</h2><span className="text-xs font-semibold uppercase tracking-wide text-muted">{sample ? 'Sponsored · sample preview' : 'Sponsored'}</span></div>
      <div className="scroll-row -mx-4 px-4 sm:mx-0 sm:px-0 pb-2">{sample ? <SampleGuard className="w-[285px] shrink-0"><ProCard c={samplePro()} sponsored className="w-full" /></SampleGuard> : list.map(c => <ProCard key={c.id} c={c} sponsored className="w-[285px] shrink-0" />)}</div>
    </section>
  )
}
