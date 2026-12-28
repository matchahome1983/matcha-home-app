'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { getCompare, setCompare } from '@/lib/compare'

// A bar that appears when someone has picked Pros to compare.
export default function CompareBar() {
  const [ids, setIds] = useState<string[]>([])
  useEffect(() => {
    const read = () => setIds(getCompare())
    read(); window.addEventListener('matcha:compare', read)
    return () => window.removeEventListener('matcha:compare', read)
  }, [])
  if (!ids.length) return null
  return (
    <div role="region" aria-label="Compare Pros" className="fixed z-40 left-3 right-3 bottom-20 md:bottom-6 md:left-1/2 md:right-auto md:-translate-x-1/2 bg-ink text-canvas rounded-full shadow-xl px-5 py-3 flex items-center gap-4">
      <span className="text-sm font-medium">{ids.length} to compare</span>
      <Link href={`/dashboard/compare?ids=${ids.join(',')}`} className={`text-sm font-semibold px-4 py-1.5 rounded-full ${ids.length > 1 ? 'bg-matcha text-matcha-foreground' : 'bg-white/20 pointer-events-none'}`}>Compare</Link>
      <button onClick={() => setCompare([])} className="text-sm underline opacity-80">Clear</button>
    </div>
  )
}
