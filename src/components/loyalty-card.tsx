'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// Show on the family dashboard. Every 5th completed booking earns 14 days of Plus.
export default function LoyaltyCard() {
  const [p, setP] = useState<{ completed: number; next_at: number; rewards: number } | null>(null)
  useEffect(() => { createClient().rpc('loyalty_progress').then(({ data }) => data && setP(data)) }, [])
  if (!p) return null
  const left = p.next_at - p.completed
  return (
    <div className="bg-sage-soft border border-matcha/25 rounded-3xl p-5">
      <p className="font-semibold">Thank-you rewards</p>
      <p className="text-sm text-muted mt-1">{p.completed} completed booking{p.completed === 1 ? '' : 's'}. {left} more to earn 14 days of Plus free.</p>
      <div className="h-2 bg-surface rounded-full mt-3 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={5} aria-valuenow={5 - left}><div className="h-full bg-matcha" style={{ width: `${((5 - left) / 5) * 100}%` }} /></div>
    </div>
  )
}
