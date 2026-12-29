'use client'

// Sample ads, for previewing how sponsored placements look. Off for everyone by default.
// Turn on in your own browser by adding ?ads=1 to any dashboard address, off with ?ads=0.
// (Or set NEXT_PUBLIC_SHOW_SAMPLE_ADS=true in Vercel to show them to everyone. Do not do that once real users join.)
import { useEffect, useState } from 'react'
import type { ProCardData } from '@/lib/pro-data'

const KEY = 'matcha_sample_ads'

export function useSamplePreview(): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    let v = process.env.NEXT_PUBLIC_SHOW_SAMPLE_ADS === 'true'
    try {
      const q = new URLSearchParams(window.location.search).get('ads')
      if (q === '1') localStorage.setItem(KEY, '1')
      if (q === '0') localStorage.removeItem(KEY)
      v = v || localStorage.getItem(KEY) === '1'
    } catch { /* storage blocked: only the env setting applies */ }
    setOn(v)
  }, [])
  return on
}

export const SAMPLE_PARTNER = {
  id: 'sample', sponsor_name: 'Sample Local Business', title: 'Spring yard cleanup, 10% off for Matcha Home families',
  body: 'This is a sample of how a partner offer looks. Real offers come from local businesses you add in Admin > Promotions.',
  cta: 'See the offer', link_url: '#', image_url: null as string | null,
}

export function samplePro(): ProCardData {
  const h = new Date(); h.setMinutes(0, 0, 0)
  const slots = [2, 3, 5].map(n => h.getTime() + n * 3600000)
  return {
    id: 'sample-pro', name: 'Sample Pro', city: 'Granite Bay', rate: 28, avatar: null, availableNow: true,
    services: ['Childcare', 'Pet sitting'], avail: [], busy: [], slots, hours: 'Weekdays 3pm to 8pm', next: null,
    rating: { avg: 4.9, count: 27 }, booked: 0, inCircle: false, badges: ['ID verified', 'Background checked', 'LiveScan'],
    years: 6, families: 18, prefs: [], visits: 80, repeatFamilies: 11, top: false, reply: null,
  }
}
