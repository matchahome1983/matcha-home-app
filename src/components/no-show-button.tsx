'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

// Records that the other person did not show up. Nothing is charged; it only becomes part of their record.
export default function NoShowButton({ bookingId, isPro }: { bookingId: string; isPro: boolean }) {
  const { confirm } = useToast()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  async function mark() {
    if (!(await confirm(isPro ? 'Mark this family as a no-show? They will be notified and it is added to their record.' : 'Report that your Pro did not show up? We will notify them and our team.', { yes: isPro ? 'Mark no-show' : 'Report' }))) return
    setBusy(true)
    const { data, error } = await createClient().rpc('report_no_show', { p_booking: bookingId })
    setBusy(false)
    setMsg(error ? 'Could not save. Try again.' : data === 'ok' ? 'Recorded. Thank you.' : data)
    if (!error && data === 'ok') router.refresh()
  }
  return (
    <div className="bg-surface border border-line rounded-3xl p-5">
      <h2 className="font-semibold">{isPro ? 'Did the family not show up?' : 'Did your Pro not show up?'}</h2>
      <p className="text-sm text-muted mt-1">Available 15 minutes after the visit time. Nothing is charged.</p>
      <button onClick={mark} disabled={busy} className="mt-3 border border-line rounded-full px-5 py-2 text-sm font-semibold hover:bg-surface-subtle disabled:opacity-60">{isPro ? 'Mark as no-show' : 'Report no-show'}</button>
      {msg && <p role="status" className="text-sm mt-2">{msg}</p>}
    </div>
  )
}
