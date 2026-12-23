'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { TIER_TEXT } from '@/lib/policy'

/** Shows what cancelling now would cost, before the person confirms. */
export default function CancelQuote({ bookingId, emergency, onEmergency }: { bookingId: string; emergency: boolean; onEmergency: (v: boolean) => void }) {
  const [tier, setTier] = useState<string | null>(null)
  const [who, setWho] = useState('')
  useEffect(() => {
    createClient().rpc('cancellation_quote', { p_booking: bookingId, p_emergency: emergency }).then(({ data }) => {
      const q = Array.isArray(data) ? data[0] : data
      setTier(q?.tier ?? null); setWho(q?.who ?? '')
    })
  }, [bookingId, emergency])
  if (!tier) return null
  const warn = tier !== 'free'
  return (
    <div className={`text-sm rounded-xl px-3 py-2 my-3 ${warn ? 'bg-amber-50 text-amber-900' : 'bg-sage-soft'}`} role="status">
      <p>{TIER_TEXT[tier]}</p>
      {who === 'family' && warn && tier !== 'emergency' && (
        <label className="flex items-center gap-2 mt-2"><input type="checkbox" checked={emergency} onChange={(e) => onEmergency(e.target.checked)} /> This is an illness or emergency</label>
      )}
    </div>
  )
}
