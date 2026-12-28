'use client'
import { createClient } from '@/lib/supabase/client'

import { INSTANT_FEE_PERCENT } from '@/lib/policy'
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { createBooking } from './actions'
import { CANCEL_POLICY, RECURRING_WEEKS } from '@/lib/policy'

interface Props {
  proId: string
  mode: 'scheduled' | 'instant'
  summary: string
  durationMin: number
  startMs?: number
  etaLow?: number
  etaHigh?: number
  clientCoords?: { lat: number; lng: number } | null
  defaultNotes?: string
  services?: string[]
  rates?: Record<string, Record<string, string>>
  onCancel: () => void
}

export default function BookingRequestForm({ proId, mode, summary, durationMin, startMs, etaLow, etaHigh, clientCoords, defaultNotes = '', services = [], rates = {}, onCancel }: Props) {
  const router = useRouter()
  const [address, setAddress] = useState('')
  const [accessNotes, setAccessNotes] = useState('')
  const [notes, setNotes] = useState(defaultNotes)
  const [familyNotes, setFamilyNotes] = useState('')
  const [isRecurring, setIsRecurring] = useState(false)
  const [service, setService] = useState(services[0] || '')
  const hourly = Number((rates[service] || {})['Per hour'])
  const estimate = Number.isFinite(hourly) && hourly > 0 ? Math.round(hourly * (durationMin / 60) * 100) / 100 : null
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [done, setDone] = useState('')
  const [eta, setEta] = useState({ low: etaLow, high: etaHigh })

  // Remembered on this device for next time.
  useEffect(() => { try { setFamilyNotes(localStorage.getItem('family_notes') || ''); setAddress(localStorage.getItem('service_address') || ''); setAccessNotes(localStorage.getItem('access_notes') || '') } catch {} }, [])
  // First booking: fill the address from the family's profile so they do not have to type it.
  useEffect(() => { (async () => { try {
    if (localStorage.getItem('service_address')) return
    const sb = createClient(); const { data: { user } } = await sb.auth.getUser(); if (!user) return
    const { data: me } = await sb.from('profiles').select('address').eq('id', user.id).single()
    if (me?.address) setAddress(a => a || String(me.address))
  } catch {} })() }, [])
  useEffect(() => { try { localStorage.setItem('family_notes', familyNotes); localStorage.setItem('service_address', address); localStorage.setItem('access_notes', accessNotes) } catch {} }, [familyNotes, address, accessNotes])

  async function submit() {
    setLoading(true); setError('')
    try {
      const res = await createBooking({
        proId, durationMin, startMs, instant: mode === 'instant', expectedLow: mode === 'instant' ? eta.low : undefined,
        notes, familyNotes, isRecurring: mode === 'scheduled' && isRecurring, address, accessNotes, service: service || undefined,
        clientLat: clientCoords?.lat, clientLng: clientCoords?.lng,
      })
      if (res.ok) {
        const more = res.extra ? ` ${res.extra.created} weekly bookings requested${res.extra.skipped ? `, ${res.extra.skipped} week(s) skipped because the Pro is not free` : ''}.` : ''
        setDone(`${mode === 'instant' ? 'Booked!' : 'Request sent!'}${more} Opening your booking…`)
        setTimeout(() => router.push(`/dashboard/bookings/${res.bookingId}`), 1200)
        return
      }
      if (res.code === 'eta_changed') setEta({ low: res.low, high: res.high })
      setError(res.error)
    } catch { setError('Something went wrong. Please try again.') }
    setLoading(false)
  }

  const field = 'w-full border border-line bg-surface rounded-xl px-3 py-2.5 text-base mb-3 focus:outline-none focus:border-matcha'
  return (
    <div className="bg-surface rounded-3xl p-6 border border-line">
      <div className="flex items-start justify-between gap-4 mb-4">
        <div>
          <h2 className="font-semibold text-lg">{mode === 'instant' ? 'Book now' : 'Request this time'}</h2>
          {mode === 'instant'
            ? <p className="text-sm text-muted mt-1">Arrives in about {eta.low}–{eta.high} min · {durationMin / 60} {durationMin === 60 ? 'hour' : 'hours'}</p>
            : <p className="text-sm text-muted mt-1">{summary}</p>}
          {mode === 'instant' && <p className="text-xs text-muted mt-1">Includes {INSTANT_FEE_PERCENT}% convenience fee. Arrival time is an estimate.</p>}
        </div>
        {!done && <button type="button" onClick={onCancel} className="text-sm text-muted underline">Change</button>}
      </div>

      {services.length > 1 && (
        <>
          <label className="block text-sm font-medium mb-1" htmlFor="svc">What do you need help with?</label>
          <select id="svc" value={service} onChange={e => setService(e.target.value)} className={field}>
            {services.map(s => <option key={s} value={s}>{s}</option>)}
          </select>
        </>
      )}
      {estimate !== null && (
        <p className="text-sm bg-sage-soft rounded-xl px-3 py-2 mb-3">
          Estimated total <b className="tabular-nums">${estimate.toFixed(2)}</b> <span className="text-muted">(${hourly.toFixed(2)}/hr x {durationMin / 60} {durationMin === 60 ? 'hour' : 'hours'}). You pay your Pro directly. Extras and travel are agreed with the Pro.</span>
        </p>
      )}
      <label className="block text-sm font-medium mb-1" htmlFor="addr">Address <span className="text-muted font-normal">(shared with your Pro only after they confirm)</span></label>
      <input id="addr" value={address} onChange={e => setAddress(e.target.value)} autoComplete="street-address" placeholder="Street, city" className={field} />
      <label className="block text-sm font-medium mb-1" htmlFor="acc">Parking or gate notes <span className="text-muted font-normal">(optional)</span></label>
      <input id="acc" value={accessNotes} onChange={e => setAccessNotes(e.target.value)} maxLength={300} placeholder="Gate code, where to park, which door" className={field} />

      {mode === 'scheduled' && (
        <label className="flex items-start gap-2 text-sm mb-3">
          <input type="checkbox" className="mt-1" checked={isRecurring} onChange={e => setIsRecurring(e.target.checked)} />
          <span>Repeat weekly at this time <span className="text-muted">(asks for {RECURRING_WEEKS} weeks in a row, only where the Pro is free)</span></span>
        </label>
      )}
      <label className="block text-sm font-medium mb-1" htmlFor="bn">Booking notes</label>
      <textarea id="bn" value={notes} onChange={e => setNotes(e.target.value)} maxLength={300} rows={2} placeholder="Anything for this visit…" className={field} />
      <label className="block text-sm font-medium mb-1" htmlFor="fn">Family notes (saved for next time)</label>
      <textarea id="fn" value={familyNotes} onChange={e => setFamilyNotes(e.target.value)} maxLength={300} rows={2} placeholder="Allergies, bedtime, house rules…" className={field} />

      <p className="text-xs text-muted mb-3">{CANCEL_POLICY}</p>
      {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-3">{error}</p>}
      {done && <p role="status" className="text-sm text-green-800 bg-green-50 rounded-xl px-3 py-2 mb-3">{done}</p>}
      <button onClick={submit} disabled={loading || !!done || address.trim().length < 8} className="w-full bg-matcha text-matcha-foreground py-3.5 rounded-xl font-semibold disabled:opacity-50">
        {loading ? 'Sending…' : mode === 'instant' ? 'Book now' : 'Send request'}
      </button>
    </div>
  )
}
