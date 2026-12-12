'use client'

import Link from 'next/link'
import Image from 'next/image'
import CircleHeart from '@/components/circle-heart'
import { IconPin, IconStar } from '@/components/icons'
import { ProCardData } from '@/lib/pro-data'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

// A result card in the style of a table-booking site: photo, rating, details, and bookable times.
export default function ProCard({ c, className = '', onCircle }: { c: ProCardData; className?: string; onCircle?: (id: string, added: boolean) => void }) {
  const today = ymdInTz(Date.now())
  const day = c.slots[0] ? dayLabel(ymdInTz(c.slots[0]), today) : ''
  return (
    <article className={`bg-surface border border-line rounded-2xl overflow-hidden flex flex-col hover:shadow-md transition-shadow ${className}`}>
      <Link href={`/dashboard/pro/${c.id}`} className="block" aria-label={`View ${c.name}`}>
        <div className="relative aspect-[16/10] bg-sage-soft">
          {c.avatar ? <Image src={c.avatar} alt="" fill sizes="(max-width:768px) 80vw, 320px" className="object-cover" />
            : <span className="absolute inset-0 flex items-center justify-center text-5xl font-semibold text-matcha">{c.name[0]}</span>}
          {c.availableNow && <span className="absolute top-3 left-3 bg-matcha text-matcha-foreground text-xs font-semibold px-2.5 py-1 rounded-full">Available now</span>}
        </div>
      </Link>
      <div className="p-4 flex-1 flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <Link href={`/dashboard/pro/${c.id}`} className="font-semibold text-lg leading-tight text-ink hover:underline truncate">{c.name}</Link>
          <CircleHeart proId={c.id} initial={c.inCircle} onChange={a => onCircle?.(c.id, a)} />
        </div>
        <div className="flex items-center gap-1.5 text-sm text-ink">
          {c.rating ? (<><span className="flex text-matcha" aria-hidden>{[1, 2, 3, 4, 5].map(i => <IconStar key={i} className={`w-4 h-4 ${i <= Math.round(c.rating!.avg) ? '' : 'opacity-25'}`} />)}</span>
            <span className="font-medium">{c.rating.avg.toFixed(1)}</span><span className="text-muted">({c.rating.count})</span></>)
            : <span className="text-muted">New on Matcha Home</span>}
        </div>
        <p className="text-sm text-muted flex items-center gap-1.5 flex-wrap">
          {c.services.slice(0, 2).join(' · ') || 'Home help'}{c.rate ? ` · $${c.rate}/hr` : ''}
          {c.city && <span className="inline-flex items-center gap-0.5"><IconPin className="w-3.5 h-3.5" />{c.city}</span>}
        </p>
        {c.booked > 0 && <p className="text-sm text-ink">Booked {c.booked} time{c.booked > 1 ? 's' : ''} this week</p>}
        <div className="mt-auto pt-3">
          {c.slots.length ? (
            <>
              <p className="text-xs text-muted mb-1.5">{day}</p>
              <div className="flex flex-wrap gap-2">
                {c.slots.map(ms => (
                  <Link key={ms} href={`/dashboard/pro/${c.id}?slot=${ms}`} className="bg-matcha hover:bg-matcha-strong text-matcha-foreground text-sm font-semibold px-3.5 py-2 rounded-lg">{formatTimeMs(ms)}</Link>
                ))}
              </div>
            </>
          ) : <Link href={`/dashboard/pro/${c.id}`} className="text-sm font-semibold text-matcha hover:underline">See availability</Link>}
        </div>
      </div>
    </article>
  )
}
