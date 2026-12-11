'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import SafetyActions, { EmergencyNote } from '@/components/safety-actions'
import CircleHeart from '@/components/circle-heart'
import ReviewForm from '../review-form'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

const REASONS = ['Schedule conflict', 'Found other care', 'Pro unavailable', 'Emergency', 'Other']
const LABEL: Record<string, string> = { completed: 'Booking completed', arrived: 'Pro arrived', finished: 'Pro marked the visit finished', cancelled: 'Booking cancelled' }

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
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setUid(user.id)
    const { data: bk } = await supabase.from('bookings').select('*').eq('id', id).single()
    setB(bk)
    if (bk) {
      const { data: p } = await supabase.from('profiles').select('id, full_name').eq('id', user.id === bk.pro_id ? bk.client_id : bk.pro_id).single()
      setOther(p)
      const { data: ev } = await supabase.from('booking_events').select('*').eq('booking_id', String(id)).order('created_at')
      setEvents(ev || [])
      if (user.id === bk.client_id) {
        const { data: rv } = await supabase.from('reviews').select('id').eq('booking_id', bk.id).eq('reviewer_id', user.id).maybeSingle()
        setReviewed(!!rv)
        const { data: cm } = await supabase.from('circle_members').select('pro_id').eq('client_id', user.id).eq('pro_id', bk.pro_id).maybeSingle()
        setInCircle(!!cm)
      }
    }
    setLoading(false)
  }, [id])
  useEffect(() => { load() }, [load])

  async function run(fn: () => PromiseLike<{ data: any; error: any }>, done: string) {
    setBusy(true); setMsg('')
    const { data, error } = await fn()
    setBusy(false)
    if (error || (data !== 'ok' && data !== 'already')) setMsg('That did not work. The booking may have changed. Refresh and try again.')
    else { setMsg(done); load() }
  }

  if (loading) return <div className="skeleton h-40 max-w-2xl mx-auto" />
  if (!b) return <p className="text-gray-600">Booking not found.</p>

  const isPro = uid === b.pro_id
  const start = Date.parse(b.start_time)
  const active = b.status === 'confirmed' || b.status === 'pending'
  const done = (t: string) => events.some(e => e.type === t)

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Link href="/dashboard/bookings" className="text-sm text-[#5c7d4e]">← Bookings</Link>
      <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">{isPro ? 'Booking with' : 'Booking with'} {other?.full_name || 'your ' + (isPro ? 'client' : 'Pro')}</h1>
            <p className="text-gray-600 mt-1">{dayLabel(ymdInTz(start), ymdInTz(Date.now()))} · {formatTimeMs(start)}</p>
          </div>
          <span className="text-xs px-2.5 py-1 rounded-full bg-gray-100 capitalize">{b.status}</span>
        </div>
        <Link href={`/dashboard/messages?with=${other?.id}`} className="inline-block mt-3 text-sm text-[#5c7d4e] font-medium">Message {other?.full_name?.split(' ')[0] || ''}</Link>
      </div>

      {b.status === 'confirmed' && start <= Date.now() && (
        <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6">
          <h2 className="font-semibold mb-1">Visit finished?</h2>
          <p className="text-sm text-gray-600 mb-3">Mark it complete so {isPro ? 'the family can leave a review' : 'you can review your Pro'}.</p>
          <button disabled={busy} onClick={() => run(() => supabase.rpc('complete_booking', { p_booking: String(id) }), 'Marked complete. Thank you!')}
            className="bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50">Mark complete</button>
        </div>
      )}

      {!isPro && b.status === 'completed' && (
        <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6 space-y-5">
          {reviewed ? <p className="font-medium text-[#5c7d4e]">Thanks for your review!</p> : <ReviewForm bookingId={String(b.id)} proId={b.pro_id} />}
          <div className="flex items-center justify-between gap-3 border-t border-[#f0ebe3] pt-4">
            <div><p className="font-medium">Loved {other?.full_name?.split(' ')[0] || 'them'}?</p><p className="text-sm text-gray-500">Add to Your Circle to book again in two taps.</p></div>
            <CircleHeart proId={b.pro_id} initial={inCircle} />
          </div>
        </div>
      )}

      {isPro && b.status === 'confirmed' && (
        <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6">
          <h2 className="font-semibold mb-1">Check in</h2>
          <p className="text-sm text-gray-600 mb-3">Let the family know when you arrive and when you finish.</p>
          <div className="flex gap-2">
            <button disabled={busy || done('arrived')} onClick={() => run(() => supabase.rpc('booking_checkin', { p_booking: String(id), p_kind: 'arrived' }), 'Family notified.')}
              className="bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50">{done('arrived') ? 'Arrived ✓' : "I've arrived"}</button>
            <button disabled={busy || !done('arrived') || done('finished')} onClick={() => run(() => supabase.rpc('booking_checkin', { p_booking: String(id), p_kind: 'finished' }), 'Family notified.')}
              className="border border-[#f0ebe3] px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50">{done('finished') ? 'Finished ✓' : "I've finished"}</button>
          </div>
        </div>
      )}

      <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6">
        <h2 className="font-semibold mb-3">Timeline</h2>
        {events.length === 0 ? <p className="text-sm text-gray-500">Nothing yet. Check-ins and changes will appear here.</p> : (
          <ol className="space-y-2">
            {events.map(e => (
              <li key={e.id} className="text-sm"><span className="font-medium">{LABEL[e.type] || e.type}</span>
                <span className="text-gray-500"> · {formatTimeMs(Date.parse(e.created_at))}{e.note ? ` · ${e.note}` : ''}</span></li>
            ))}
          </ol>
        )}
      </div>

      {active && (
        <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6">
          <h2 className="font-semibold mb-1">Cancel this booking</h2>
          <p className="text-sm text-gray-600 mb-3">The other person is notified right away.</p>
          <select aria-label="Reason" value={reason} onChange={e => setReason(e.target.value)} className="border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm mr-2">
            {REASONS.map(r => <option key={r}>{r}</option>)}
          </select>
          <button disabled={busy} onClick={() => confirm('Cancel this booking?') && run(() => supabase.rpc('cancel_booking', { p_booking: String(id), p_reason: reason }), 'Booking cancelled.')}
            className="border border-red-200 text-red-700 px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50">Cancel booking</button>
        </div>
      )}

      {msg && <p role="status" className="text-sm text-gray-700">{msg}</p>}
      <EmergencyNote />
      {other && <SafetyActions userId={other.id} userName={other.full_name} bookingId={String(id)} />}
    </div>
  )
}
