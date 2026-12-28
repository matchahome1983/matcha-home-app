'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// "Tell me when there is an opening." Sits under the booking calendar.
export default function WaitlistButton({ proId, name }: { proId: string; name?: string }) {
  const [on, setOn] = useState<boolean | null>(null)
  const [msg, setMsg] = useState('')
  const who = name || 'this Pro'
  useEffect(() => {
    const sb = createClient()
    sb.rpc('my_waitlist').then(({ data }: any) => setOn(!!(data || []).find((r: any) => r.pro_id === proId)))
  }, [proId])
  async function toggle() {
    const sb = createClient(); setMsg('')
    if (on) { await sb.rpc('leave_waitlist', { p_pro: proId }); setOn(false); return }
    const { data, error } = await sb.rpc('join_waitlist', { p_pro: proId })
    if (error || data !== 'ok') setMsg(error ? 'Could not join. Try again.' : data); else setOn(true)
  }
  if (on === null) return null
  return (
    <div className="mt-4 bg-surface-subtle border border-line rounded-2xl p-4 text-sm">
      <p className="font-medium">{on ? `You are on ${who}'s waitlist.` : 'Do not see a time that works?'}</p>
      <p className="text-muted mt-0.5">{on ? 'We will notify you the moment a time opens up.' : `Join the waitlist and we will tell you when ${who} has an opening.`}</p>
      <button onClick={toggle} className={`mt-3 rounded-full px-4 py-2 font-semibold ${on ? 'border border-line' : 'bg-matcha text-matcha-foreground'}`}>{on ? 'Leave waitlist' : 'Join waitlist'}</button>
      {msg && <p role="alert" className="text-red-700 mt-2">{msg}</p>}
    </div>
  )
}
