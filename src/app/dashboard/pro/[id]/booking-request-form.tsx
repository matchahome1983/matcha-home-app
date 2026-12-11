'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { CalendarPlus, CheckCircle2, Repeat, Sparkles, X } from 'lucide-react'
import { createBooking } from './actions'

interface Props {
  proId: string
  mode: 'scheduled' | 'instant'
  summary: string
  durationMin: number
  startMs?: number
  etaLow?: number
  etaHigh?: number
  showArrivalRange?: boolean
  onCancel: () => void
}

export default function BookingRequestForm({
  proId,
  mode,
  summary,
  durationMin,
  startMs,
  etaLow,
  etaHigh,
  showArrivalRange = true,
  onCancel,
}: Props) {
  const [notes, setNotes] = useState('')
  const [familyNotes, setFamilyNotes] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [eta, setEta] = useState({ low: etaLow, high: etaHigh })
  const router = useRouter()

  useEffect(() => {
    try {
      const s = localStorage.getItem('family_notes')
      if (s) setFamilyNotes(s)
    } catch {}
  }, [])

  useEffect(() => {
    try {
      if (familyNotes) localStorage.setItem('family_notes', familyNotes)
    } catch {}
  }, [familyNotes])

  async function submit() {
    setLoading(true)
    setError('')
    try {
      const res = await createBooking({
        proId,
        durationMin,
        startMs,
        instant: mode === 'instant',
        expectedLow: mode === 'instant' ? eta.low : undefined,
        notes,
        familyNotes,
        isRecurring,
      })
      if (res.ok) {
        setDone(
          mode === 'instant'
            ? 'Booked! Opening messages…'
            : 'Request sent! Opening messages…'
        )
        setTimeout(() => router.push(`/dashboard/messages?with=${res.proId}`), 900)
        return
      }
      if (res.code === 'eta_changed') setEta({ low: res.low, high: res.high })
      setError(res.error)
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setLoading(false)
  }

  const inputClass =
    'w-full rounded-2xl bg-surface-subtle/60 border border-line px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-matcha/30 focus:bg-surface transition'

  return (
    <div className="bg-surface rounded-3xl p-5 sm:p-6 border border-line shadow-xs space-y-4">
      <div className="flex items-start justify-between gap-4 pb-3 border-b border-line">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-matcha">
            {mode === 'instant' ? (
              <>
                <Sparkles className="h-3.5 w-3.5" />
                Instant booking
              </>
            ) : (
              <>
                <CalendarPlus className="h-3.5 w-3.5" />
                Confirm visit details
              </>
            )}
          </span>
          <h2 className="font-serif text-xl font-semibold mt-0.5">
            {mode === 'instant' ? 'Book now' : 'Request this time'}
          </h2>
          {mode === 'instant' ? (
            <p className="text-sm text-muted mt-1 tabular-nums">
              {showArrivalRange && eta.low != null
                ? `Arrives in about ${eta.low}–${eta.high} min`
                : 'Arrival time confirmed after booking'}{' '}
              · {durationMin / 60} {durationMin === 60 ? 'hour' : 'hours'}
            </p>
          ) : (
            <p className="text-sm text-muted mt-1 tabular-nums">{summary}</p>
          )}
          {mode === 'instant' && (
            <p className="text-xs text-muted mt-1">
              Includes 10% convenience fee. Arrival time is an estimate.
            </p>
          )}
        </div>

        {!done && (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-line text-xs font-semibold text-muted hover:text-ink hover:bg-surface-subtle transition"
          >
            <X className="h-3.5 w-3.5" />
            Change
          </button>
        )}
      </div>

      <label className="flex items-center gap-3 p-3 rounded-2xl bg-surface-subtle/70 border border-line/80 text-sm cursor-pointer">
        <input
          type="checkbox"
          checked={isRecurring}
          onChange={(e) => setIsRecurring(e.target.checked)}
          className="h-4 w-4 rounded accent-matcha"
        />
        <Repeat className="h-4 w-4 text-matcha shrink-0" />
        <span className="font-medium">Make this recurring (weekly)</span>
      </label>

      <div className="space-y-3">
        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5" htmlFor="bn">
            Booking notes
          </label>
          <textarea
            id="bn"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any details for this visit…"
            maxLength={300}
            rows={2}
            className={inputClass}
          />
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5" htmlFor="fn">
            Family notes (saved for next time)
          </label>
          <textarea
            id="fn"
            value={familyNotes}
            onChange={(e) => setFamilyNotes(e.target.value)}
            placeholder="Allergies, bedtime routine, special instructions…"
            maxLength={300}
            rows={2}
            className={inputClass}
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-2xl px-4 py-2.5"
        >
          {error}
        </p>
      )}

      {done && (
        <p
          role="status"
          className="text-sm text-matcha bg-sage-soft border border-matcha/25 rounded-2xl px-4 py-2.5 flex items-center gap-2 font-medium"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {done}
        </p>
      )}

      <button
        type="button"
        onClick={submit}
        disabled={loading || !!done}
        className="w-full h-12 rounded-full bg-matcha text-matcha-foreground text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition"
      >
        {loading
          ? 'Sending…'
          : mode === 'instant'
          ? 'Book now'
          : 'Send request'}
      </button>
    </div>
  )
}