'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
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

export default function BookingRequestForm({ proId, mode, summary, durationMin, startMs, etaLow, etaHigh, showArrivalRange = true, onCancel }: Props) {
  const [notes, setNotes] = useState('')
  const [familyNotes, setFamilyNotes] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [eta, setEta] = useState({ low: etaLow, high: etaHigh })
  const router = useRouter()

  // Family notes are remembered for next time.
  useEffect(() => { try { const s = localStorage.getItem('family_notes'); if (s) setFamilyNotes(s) } catch {} }, [])
  useEffect(() => { try { if (familyNotes) localStorage.setItem('family_notes', familyNotes) } catch {} }, [familyNotes])

  async function submit() {
    setLoading(true); setError('')
    try {
      const res = await createBooking({
        proId, durationMin, startMs, instant: mode === 'instant',
        expectedLow: mode === 'instant' ? eta.low : undefined, notes, familyNotes, isRecurring,
      })
      if (res.ok) {
        setDone(mode === 'instant' ? 'Booked! Opening messages…' : 'Request sent! Opening messages…')
        setTimeout(() => router.push(`/dashboard/messages?with=${res.proId}`), 900)
        return
      }
      if (res.code === 'eta_changed') setEta({ low: res.low, high: res.high })
      setError(res.error)
    } catch { setError('Something went wrong. Please try again.') }
    setLoading(false)
  }

  const field = 'w-full border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm mb-3'
  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3]">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="font-semibold">{mode === 'instant' ? 'Book now' : 'Request this time'}</h2>
          {mode === 'instant' ? (
            <p className="text-sm text-gray-600 mt-1">
              {showArrivalRange && eta.low != null ? `Arrives in about ${eta.low}–${eta.high} min` : 'Arrival time confirmed after booking'}
              {' · '}{durationMin / 60} {durationMin === 60 ? 'hour' : 'hours'}
            </p>
          ) : <p className="text-sm text-gray-600 mt-1">{summary}</p>}
          {mode === 'instant' && <p className="text-xs text-gray-400 mt-1">Includes 10% convenience fee. Arrival time is an estimate.</p>}
        </div>
        {!done && <button type="button" onClick={onCancel} className="text-sm text-gray-500">Change</button>}
      </div>

      <label className="flex items-center gap-2 text-sm mb-3">
        <input type="checkbox" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} /> Make this recurring (weekly)
      </label>
      <label className="block text-sm font-medium mb-1" htmlFor="bn">Booking notes</label>
      <textarea id="bn" value={notes} onChange={e => setNotes(e.target.value)} placeholder="Any details for this booking…" maxLength={300} rows={2} className={field} />
      <label className="block text-sm font-medium mb-1" htmlFor="fn">Family notes (saved for next time)</label>
      <textarea id="fn" value={familyNotes} onChange={e => setFamilyNotes(e.target.value)} placeholder="Allergies, bedtime, special instructions…" maxLength={300} rows={2} className={field} />

      {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">{error}</p>}
      {done && <p role="status" className="text-sm text-green-800 bg-green-50 rounded-xl px-3 py-2 mb-3">{done}</p>}

      <button onClick={submit} disabled={loading || !!done} className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl text-sm font-medium disabled:opacity-50">
        {loading ? 'Sending...' : mode === 'instant' ? 'Book now' : 'Send request'}
      </button>
    </div>
  )
}
