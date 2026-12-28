'use client'

// Plain-language booking status: what is happening now, what happens next, and a dated timeline.
import { formatTimeMs, dayLabel, ymdInTz } from '@/lib/scheduling'

type Ev = { id: string | number; type: string; created_at: string; note?: string | null }
const LABEL: Record<string, string> = { on_my_way: 'Pro is on the way', arrived: 'Pro arrived', finished: 'Pro finished the visit' }

function when(ms: number) { return `${dayLabel(ymdInTz(ms), ymdInTz(Date.now()))} ${formatTimeMs(ms)}` }

export default function BookingStatus({ b, events, isPro, who }: { b: any; events: Ev[]; isPro: boolean; who: string }) {
  const has = (t: string) => events.find(e => e.type === t)
  const start = Date.parse(b.start_time)
  const first = (who || (isPro ? 'the family' : 'your Pro')).split(' ')[0]
  const status: string = b.status
  const ended = ['cancelled', 'declined', 'expired'].includes(status)

  let tone = 'bg-sage-soft', title = '', next = ''
  if (status === 'pending' || status === 'open') {
    title = isPro ? 'Waiting for your answer' : `Waiting for ${first} to confirm`
    next = isPro ? 'Accept or decline this request. The family is notified right away.' : `Requests are usually answered quickly. You will get an email and a notification, and you are not charged by Matcha Home.`
  } else if (status === 'confirmed') {
    if (has('finished')) { title = 'Visit finished'; next = isPro ? 'Mark the booking complete.' : 'Mark the booking complete, then leave a review.' }
    else if (has('arrived')) { title = `${isPro ? 'You are' : first + ' is'} at the home`; next = 'The visit is under way.' }
    else if (has('on_my_way')) { title = `${isPro ? 'You are' : first + ' is'} on the way`; next = 'Arrival is shown here as soon as it is confirmed.' }
    else if (start <= Date.now()) { title = 'Visit time'; next = isPro ? 'Tap "I\'m on my way" when you leave.' : `${first} will update you here when they leave.` }
    else { title = 'Confirmed'; next = `Visit starts ${when(start)}. You will get a reminder before it.` }
  } else if (status === 'completed') { title = 'Completed'; next = isPro ? 'Thank you. The family can now leave a review.' : 'Thank you. Please leave a review, and book again in one tap.' }
  else if (status === 'declined') { tone = 'bg-surface-subtle'; title = 'Declined'; next = isPro ? 'This request was declined.' : `${first} could not take this visit. Try another Pro or time.` }
  else if (status === 'expired') { tone = 'bg-surface-subtle'; title = 'Expired'; next = 'No answer came in time. Nobody was charged. Try another time or Pro.' }
  else if (status === 'cancelled') {
    tone = 'bg-surface-subtle'
    const mine = b.cancelled_by && (isPro ? b.cancelled_by === b.pro_id : b.cancelled_by === b.client_id)
    title = b.cancelled_by ? (mine ? 'You cancelled' : `${first} cancelled`) : 'Cancelled'
    next = b.cancel_tier && b.cancel_tier !== 'free' && b.cancel_tier !== 'none' ? 'This was a late cancellation, noted on the booking.' : 'Cancelled in the free window. No fee applies.'
  }

  const rows: { label: string; at?: string; done: boolean }[] = [
    { label: 'Requested', at: b.created_at, done: true },
    { label: status === 'pending' || status === 'open' ? 'Confirmation' : ended && status !== 'cancelled' ? status[0].toUpperCase() + status.slice(1) : 'Confirmed', done: !(status === 'pending' || status === 'open') },
    ...(ended ? [] : [
      { label: 'Pro on the way', at: has('on_my_way')?.created_at, done: !!has('on_my_way') || !!has('arrived') || !!has('finished') || status === 'completed' },
      { label: 'Arrived', at: has('arrived')?.created_at, done: !!has('arrived') || !!has('finished') || status === 'completed' },
      { label: 'Finished', at: has('finished')?.created_at, done: !!has('finished') || status === 'completed' },
      { label: 'Completed', done: status === 'completed' },
    ]),
    ...(status === 'cancelled' ? [{ label: 'Cancelled', done: true }] : []),
  ]
  const current = rows.findIndex(r => !r.done)

  return (
    <div>
      <div className={`${tone} rounded-2xl px-4 py-3 mt-5`} role="status">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted mt-0.5">{next}</p>
      </div>
      <ol className="mt-5 space-y-0" aria-label="Booking timeline">
        {rows.map((r, i) => (
          <li key={r.label} className="flex gap-3">
            <div className="flex flex-col items-center">
              <span className={`mt-1 h-3 w-3 rounded-full border-2 ${r.done ? 'bg-matcha border-matcha' : i === current ? 'border-matcha bg-surface' : 'border-line bg-surface'}`} />
              {i < rows.length - 1 && <span className={`w-0.5 flex-1 min-h-[1.5rem] ${r.done ? 'bg-matcha' : 'bg-line'}`} />}
            </div>
            <div className="pb-3">
              <p className={`text-sm ${r.done ? 'font-semibold' : i === current ? 'font-medium' : 'text-muted'}`}>{r.label}{r.done ? <span className="sr-only"> (done)</span> : i === current ? <span className="sr-only"> (next)</span> : null}</p>
              {r.at && <p className="text-xs text-muted">{when(Date.parse(r.at))}</p>}
            </div>
          </li>
        ))}
      </ol>
      {events.some(e => e.note) && (
        <ul className="mt-2 space-y-1">{events.filter(e => e.note).map(e => <li key={e.id} className="text-xs text-muted">{LABEL[e.type] || e.type}: {e.note}</li>)}</ul>
      )}
    </div>
  )
}
