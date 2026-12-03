'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBooking } from './actions'

interface Props {
  proId: string
  mode: 'scheduled' | 'instant'
  summary: string              // e.g. "Sat, Dec 5 · 5:00 PM–7:00 PM"
  durationMin: number
  startMs?: number             // scheduled bookings
  etaLow?: number              // Book now: arrival range the family saw
  etaHigh?: number
  showArrivalRange?: boolean   // false when the estimate is only a guess
  onCancel: () => void
}

export default function BookingRequestForm({
  proId, mode, summary, durationMin, startMs, etaLow, etaHigh, showArrivalRange = true, onCancel,
}: Props) {
  const [notes, setNotes] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [eta, setEta] = useState({ low: etaLow, high: etaHigh })
  const router = useRouter()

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
        isRecurring,
      })
      if (res.ok) {
        router.push('/dashboard/bookings?sent=true')
        return
      }
      if (res.code === 'eta_changed') setEta({ low: res.low, high: res.high })
      setError(res.error)
    } catch {
      setError('Something went wrong. Please try again.')
    }
    setLoading(false) // always release the button, even after an error
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3]">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="font-semibold">{mode === 'instant' ? 'Book now' : 'Request this time'}</h2>
          {mode === 'instant' ? (
            <p className="text-sm text-gray-600 mt-1">
              {showArrivalRange && eta.low != null
                ? `Arrives in about ${eta.low}–${eta.high} min`
                : 'Arrival time confirmed after booking'}
              {' · '}{durationMin / 60} {durationMin === 60 ? 'hour' : 'hours'}
            </p>
          ) : (
            <p className="text-sm text-gray-600 mt-1">{summary}</p>
          )}
          {mode === 'instant' && (
            <p className="text-xs text-gray-400 mt-1">Includes 10% convenience fee. Arrival time is an estimate.</p>
          )}
        </div>
        <button type="button" onClick={onCancel} className="text-sm text-gray-500 hover:text-gray-700">
          Change
        </button>
      </div>

      <label className="flex items-center gap-2 text-sm mb-3">
        <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} />
        Make this weekly
      </label>

      <textarea
        placeholder="Notes (optional)"
        value={notes}
        onChange={e => setNotes(e.target.value)}
        rows={2}
        className="w-full border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm mb-4"
      />

      {error && (
        <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-4">
          {error}
        </p>
      )}

      <button
        onClick={submit}
        disabled={loading}
        className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl text-sm font-medium disabled:opacity-50"
      >
        {loading ? 'Sending...' : mode === 'instant' ? 'Book now' : 'Send request'}
      </button>
    </div>
  )
}
