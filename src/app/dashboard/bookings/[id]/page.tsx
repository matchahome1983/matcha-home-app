'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  Clock,
  MessageCircle,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import SafetyActions, { EmergencyNote } from '@/components/safety-actions'
import CircleHeart from '@/components/circle-heart'
import ReviewForm from '../review-form'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

const REASONS = [
  'Schedule conflict',
  'Found other care',
  'Pro unavailable',
  'Emergency',
  'Other',
]

const LABEL: Record<string, string> = {
  completed: 'Booking completed',
  arrived: 'Pro arrived',
  finished: 'Pro marked the visit finished',
  cancelled: 'Booking cancelled',
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const supabase = createClient()
  const [b, setB] = useState<any>(null)
  const [uid, setUid] = useState('')
  const [other, setOther] = useState<any>(null)
  const [events, setEvents] = useState<any[]>([])
  const [reason, setReason] = useState(REASONS[0])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [reviewed, setReviewed] = useState(false)
  const [inCircle, setInCircle] = useState(false)

  const load = useCallback(async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return
    setUid(user.id)

    const { data: bk } = await supabase
      .from('bookings')
      .select('*')
      .eq('id', id)
      .single()
    setB(bk)

    if (bk) {
      const { data: p } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('id', user.id === bk.pro_id ? bk.client_id : bk.pro_id)
        .single()
      setOther(p)

      const { data: ev } = await supabase
        .from('booking_events')
        .select('*')
        .eq('booking_id', String(id))
        .order('created_at')
      setEvents(ev || [])

      if (user.id === bk.client_id) {
        const { data: rv } = await supabase
          .from('reviews')
          .select('id')
          .eq('booking_id', bk.id)
          .eq('reviewer_id', user.id)
          .maybeSingle()
        setReviewed(!!rv)

        const { data: cm } = await supabase
          .from('circle_members')
          .select('pro_id')
          .eq('client_id', user.id)
          .eq('pro_id', bk.pro_id)
          .maybeSingle()
        setInCircle(!!cm)
      }
    }
    setLoading(false)
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  async function run(
    fn: () => PromiseLike<{ data: any; error: any }>,
    doneText: string
  ) {
    setBusy(true)
    setMsg('')
    const { data, error } = await fn()
    setBusy(false)
    if (error || (data !== 'ok' && data !== 'already')) {
      setMsg(
        'That did not work. The booking may have changed. Refresh and try again.'
      )
    } else {
      setMsg(doneText)
      load()
    }
  }

  if (loading)
    return (
      <div className="max-w-2xl mx-auto h-48 rounded-3xl bg-surface border border-line animate-pulse" />
    )
  if (!b)
    return (
      <div className="max-w-2xl mx-auto bg-surface border border-line rounded-3xl p-8 text-center">
        <p className="text-sm text-muted">Booking not found.</p>
      </div>
    )

  const isPro = uid === b.pro_id
  const start = Date.parse(b.start_time)
  const active = b.status === 'confirmed' || b.status === 'pending'
  const done = (t: string) => events.some((e) => e.type === t)

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Link
        href="/dashboard/bookings"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-matcha hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Bookings
      </Link>

      {/* Main Booking Header Card */}
      <section className="bg-surface border border-line rounded-3xl p-6 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-matcha">
              Booking details
            </p>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold mt-1">
              Booking with {other?.full_name || `your ${isPro ? 'client' : 'Pro'}`}
            </h1>
            <p className="text-sm text-muted mt-1.5 flex items-center gap-1.5 tabular-nums">
              <Calendar className="h-4 w-4 text-matcha" />
              {dayLabel(ymdInTz(start), ymdInTz(Date.now()))} ·{' '}
              {formatTimeMs(start)}
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-sage-soft text-matcha capitalize">
            {b.status}
          </span>
        </div>

        {other?.id && (
          <div className="mt-4 pt-4 border-t border-line">
            <Link
              href={`/dashboard/messages?with=${other.id}`}
              className="inline-flex items-center gap-2 text-sm font-semibold text-matcha hover:underline"
            >
              <MessageCircle className="h-4 w-4" />
              Message {other?.full_name?.split(' ')[0] || ''}
            </Link>
          </div>
        )}
      </section>

      {/* Pro Live Check-In Controls */}
      {isPro && b.status === 'confirmed' && (
        <section className="bg-surface border border-line rounded-3xl p-6 space-y-4">
          <div>
            <h2 className="font-serif text-xl font-semibold">Check in</h2>
            <p className="text-sm text-muted mt-0.5">
              Let the family know when you arrive and when you finish.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              disabled={busy || done('arrived')}
              onClick={() =>
                run(
                  () =>
                    supabase.rpc('booking_checkin', {
                      p_booking: String(id),
                      p_kind: 'arrived',
                    }),
                  'Family notified.'
                )
              }
              className="bg-matcha hover:opacity-95 text-matcha-foreground px-5 h-11 rounded-full text-sm font-semibold disabled:opacity-50 transition"
            >
              {done('arrived') ? 'Arrived ✓' : "I've arrived"}
            </button>
            <button
              type="button"
              disabled={busy || !done('arrived') || done('finished')}
              onClick={() =>
                run(
                  () =>
                    supabase.rpc('booking_checkin', {
                      p_booking: String(id),
                      p_kind: 'finished',
                    }),
                  'Family notified.'
                )
              }
              className="border border-line bg-surface hover:bg-surface-subtle text-ink px-5 h-11 rounded-full text-sm font-semibold disabled:opacity-50 transition"
            >
              {done('finished') ? 'Finished ✓' : "I've finished"}
            </button>
          </div>
        </section>
      )}

      {/* Mark Complete Card */}
      {b.status === 'confirmed' && start <= Date.now() && (
        <section className="bg-surface border border-line rounded-3xl p-6">
          <h2 className="font-serif text-xl font-semibold">Visit finished?</h2>
          <p className="text-sm text-muted mt-1">
            Mark it complete so{' '}
            {isPro ? 'the family can leave a review' : 'you can review your Pro'}.
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(
                () =>
                  supabase.rpc('complete_booking', {
                    p_booking: String(id),
                  }),
                'Marked complete. Thank you!'
              )
            }
            className="mt-4 inline-flex items-center gap-2 bg-matcha hover:opacity-95 text-matcha-foreground px-5 h-11 rounded-full text-sm font-semibold disabled:opacity-50 transition"
          >
            <CheckCircle2 className="h-4 w-4" />
            Mark complete
          </button>
        </section>
      )}

      {/* Post-Booking Review & Circle Prompt */}
      {!isPro && b.status === 'completed' && (
        <section className="bg-surface border border-line rounded-3xl p-6 space-y-5">
          {reviewed ? (
            <p className="font-semibold text-matcha">Thanks for your review!</p>
          ) : (
            <ReviewForm bookingId={String(b.id)} proId={b.pro_id} />
          )}
          <div className="flex items-center justify-between gap-4 border-t border-line pt-4">
            <div>
              <p className="font-semibold text-sm">
                Loved {other?.full_name?.split(' ')[0] || 'them'}?
              </p>
              <p className="text-xs text-muted mt-0.5">
                Add to Your Circle to book again in two taps.
              </p>
            </div>
            <CircleHeart proId={b.pro_id} initial={inCircle} />
          </div>
        </section>
      )}

      {/* Activity Timeline */}
      <section className="bg-surface border border-line rounded-3xl p-6">
        <h2 className="font-serif text-xl font-semibold mb-3">Timeline</h2>
        {events.length === 0 ? (
          <p className="text-sm text-muted">
            Nothing yet. Check-ins and changes will appear here.
          </p>
        ) : (
          <ol className="space-y-2.5">
            {events.map((e) => (
              <li
                key={e.id}
                className="flex items-start gap-2.5 text-sm py-1.5 border-b border-line/60 last:border-0"
              >
                <Clock className="h-4 w-4 text-matcha shrink-0 mt-0.5" />
                <div>
                  <span className="font-semibold">
                    {LABEL[e.type] || e.type}
                  </span>
                  <span className="text-muted tabular-nums">
                    {' '}
                    · {formatTimeMs(Date.parse(e.created_at))}
                    {e.note ? ` · ${e.note}` : ''}
                  </span>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>

      {/* Cancel Booking */}
      {active && (
        <section className="bg-surface border border-line rounded-3xl p-6 space-y-3">
          <div>
            <h2 className="font-serif text-xl font-semibold">
              Cancel this booking
            </h2>
            <p className="text-sm text-muted mt-0.5">
              The other person is notified right away.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2.5">
            <select
              aria-label="Reason"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-11 border border-line bg-surface rounded-2xl px-3.5 text-sm"
            >
              {REASONS.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                confirm('Cancel this booking?') &&
                run(
                  () =>
                    supabase.rpc('cancel_booking', {
                      p_booking: String(id),
                      p_reason: reason,
                    }),
                  'Booking cancelled.'
                )
              }
              className="h-11 px-5 rounded-full border border-red-200 text-red-700 hover:bg-red-50 text-sm font-semibold disabled:opacity-50 transition"
            >
              Cancel booking
            </button>
          </div>
        </section>
      )}

      {msg && (
        <p role="status" className="text-sm font-medium text-ink px-1">
          {msg}
        </p>
      )}
      <EmergencyNote />
      {other && (
        <SafetyActions
          userId={other.id}
          userName={other.full_name}
          bookingId={String(id)}
        />
      )}
    </div>
  )
}