'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

/** Put on a booking that has a recurrence_group. Cancels every future visit in the series. */
export function CancelSeriesButton({ group }: { group: string }) {
  const { confirm } = useToast()
  const [msg, setMsg] = useState('')
  async function go() {
    if (!(await confirm('Cancel all future visits in this repeating booking? Visits inside the free-cancellation window follow the cancellation policy.', { yes: 'Cancel visits', danger: true }))) return
    const { data, error } = await createClient().rpc('cancel_series', { p_group: group })
    setMsg(error ? error.message : `Cancelled ${data} future visit${data === 1 ? '' : 's'}.`)
  }
  return <div className="my-3"><button onClick={go} className="text-sm font-semibold border border-red-300 text-red-700 rounded-full px-4 py-2">Cancel all future visits</button>{msg && <p className="text-sm mt-1" role="status">{msg}</p>}</div>
}

/** Family: ask nearby Pros who opted in to same-day requests. Put it on the Find page. */
export function SameDayRequest() {
  const [service, setService] = useState(''); const [hours, setHours] = useState(2); const [when, setWhen] = useState(''); const [msg, setMsg] = useState('')
  async function go() {
    const { data, error } = await createClient().rpc('request_same_day', { p_service: service || 'help', p_start: new Date(when).toISOString(), p_hours: hours })
    if (error) return setMsg(error.message)
    setMsg(data === -2 ? 'Choose a time within the next 24 hours.' : data === -3 ? 'You asked recently. Please wait 30 minutes.' : data === 0 ? 'No Pros nearby are taking same-day requests right now. Try browsing available Pros.' : data > 0 ? `Sent to ${data} nearby Pro${data === 1 ? '' : 's'}. Replies come in Messages.` : 'Please sign in.')
  }
  return (
    <section className="bg-surface border border-line rounded-2xl p-5 space-y-3">
      <h2 className="font-semibold">Need help today?</h2>
      <input className="w-full border border-line rounded-xl px-3 py-2 bg-surface" placeholder="What do you need? (babysitting, dog walk…)" value={service} onChange={(e) => setService(e.target.value)} aria-label="What you need" />
      <div className="flex gap-2"><input type="datetime-local" className="flex-1 border border-line rounded-xl px-3 py-2 bg-surface" value={when} onChange={(e) => setWhen(e.target.value)} aria-label="Start time" />
        <select className="border border-line rounded-xl px-2 bg-surface" value={hours} onChange={(e) => setHours(+e.target.value)} aria-label="Hours">{[1, 2, 3, 4, 6, 8].map((h) => <option key={h} value={h}>{h} hr</option>)}</select></div>
      <button onClick={go} disabled={!when} className="bg-matcha text-matcha-foreground rounded-full px-5 py-2 font-semibold disabled:opacity-40">Ask nearby Pros</button>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </section>
  )
}
