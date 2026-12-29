'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'
/** Alerts the other person and the Matcha Home team. It is not an emergency line. */
export default function SosButton({ bookingId }: { bookingId: string }) {
  const { confirm } = useToast()
  const [state, setState] = useState<'idle' | 'sent' | 'error'>('idle')
  async function send() {
    if (!(await confirm('Alert the other person and the Matcha Home team? If anyone is in danger, call 911 first.', { yes: 'Send alert', danger: true }))) return
    const { data, error } = await createClient().rpc('sos_alert', { p_booking: bookingId })
    setState(error || data !== 'ok' ? 'error' : 'sent')
  }
  return (
    <div className="my-4">
      <button onClick={send} className="border border-red-400 text-red-700 rounded-full px-4 py-2 text-sm font-semibold">Safety alert</button>
      <p className="text-xs text-muted mt-1">In an emergency, call <a className="underline" href="tel:911">911</a>. This button alerts the other person and our team; it does not call for help.</p>
      {state === 'sent' && <p className="text-sm mt-1" role="status">Alert sent.</p>}
      {state === 'error' && <p className="text-sm mt-1" role="alert">Could not send. Please call 911 or contact us directly.</p>}
    </div>
  )
}
