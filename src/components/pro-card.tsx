'use client'

import Link from 'next/link'
import Image from 'next/image'
import CircleHeart from '@/components/circle-heart'
import { IconClock, IconPin, IconStar } from '@/components/icons'
import { ProCardData } from '@/lib/pro-data'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

type Props = { c: ProCardData; className?: string; slots?: number[]; duration?: number; people?: string; onCircle?: (id: string, added: boolean) => void }

// A Pro result card: photo, rating, details, and real bookable times (each time opens booking).
export default function ProCard({ c, className = '', slots, duration, people, onCircle }: Props) {
  const times = slots ?? c.slots
  const today = ymdInTz(Date.now())
  const qs = (ms: number) => `?slot=${ms}${duration ? `&duration=${duration}` : ''}${people ? `&people=${people}` : ''}`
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
        {(c.years || c.families) ? <p className="text-xs text-muted">{c.years ? `${c.years}+ yrs experience` : ''}{c.years && c.families ? ' · ' : ''}{c.families ? `Helped ${c.families} families` : ''}</p> : null}
        {(c.visits > 0 || c.repeatFamilies > 0) && <p className="text-xs text-ink">{c.visits > 0 ? `${c.visits} finished visit${c.visits > 1 ? 's' : ''}` : ''}{c.visits > 0 && c.repeatFamilies > 0 ? ' · ' : ''}{c.repeatFamilies > 0 ? `${c.repeatFamilies} ${c.repeatFamilies > 1 ? 'families' : 'family'} booked again` : ''}</p>}
        {c.badges.length > 0 && <div className="flex flex-wrap gap-1.5">{c.badges.slice(0, 3).map(b => <span key={b} className="text-[11px] font-medium bg-sage-soft text-matcha px-2 py-0.5 rounded-full">✓ {b}</span>)}</div>}
        <p className="text-xs text-muted flex items-start gap-1.5"><IconClock className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{c.hours}</span></p>
        {c.booked > 0 && <p className="text-sm text-ink">Booked {c.booked} time{c.booked > 1 ? 's' : ''} this week</p>}
        <div className="mt-auto pt-3">
          {times.length ? (
            <>
              <p className="text-xs text-muted mb-1.5">{dayLabel(ymdInTz(times[0]), today)}</p>
              <div className="flex flex-wrap gap-2">
                {times.map(ms => <Link key={ms} href={`/dashboard/pro/${c.id}${qs(ms)}`} className="bg-matcha hover:bg-matcha-strong text-matcha-foreground text-sm font-semibold px-3.5 py-2 rounded-lg">{formatTimeMs(ms)}</Link>)}
              </div>
            </>
          ) : <Link href={`/dashboard/pro/${c.id}`} className="text-sm font-semibold text-matcha hover:underline">See availability</Link>}
        </div>
      </div>
    </article>
  )
}
