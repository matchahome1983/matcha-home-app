'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// "Tell me when this Pro has openings." The Pro's availability changes trigger a notification.
export default function WaitlistButton({ proId }: { proId: string }) {
  const [state, setState] = useState<'idle' | 'busy' | 'on' | 'error'>('idle')
  async function join() {
    setState('busy')
    const { data, error } = await createClient().rpc('join_waitlist', { p_pro: proId })
    setState(error || (data !== 'ok' && data !== 'already') ? 'error' : 'on')
  }
  if (state === 'on') return <p role="status" className="text-sm font-medium text-matcha">You’re on the list. We’ll notify you when this Pro adds times.</p>
  return (
    <div>
      <button onClick={join} disabled={state === 'busy'} className="border border-matcha text-matcha font-semibold px-4 py-2 rounded-full text-sm disabled:opacity-50">
        {state === 'busy' ? 'Adding…' : 'Notify me when times open'}
      </button>
      {state === 'error' && <p role="alert" className="text-xs text-red-700 mt-2">Could not add you. Please try again.</p>}
    </div>
  )
}
