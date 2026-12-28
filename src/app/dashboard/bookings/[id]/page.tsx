'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { getPeople } from '@/lib/people'
import SafetyActions, { EmergencyNote } from '@/components/safety-actions'
import CircleHeart from '@/components/circle-heart'
import AddressCard from '@/components/address-card'
import CancelQuote from '@/components/cancel-quote'
import DoorPin from '@/components/door-pin'
import FamilyInfoCard from '@/components/family-info-card'
import VisitFeed from '@/components/visit-feed'
import SosButton from '@/components/sos-button'
import IntakeForm from '@/components/intake-form'
import BookingExtras from '@/components/booking-extras'
import SafetyCheckin from '@/components/safety-checkin'
import { CancelSeriesButton } from '@/components/series-and-same-day'
import ReviewForm from '../review-form'
import { CANCEL_POLICY, FREE_CANCEL_HOURS } from '@/lib/policy'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

const REASONS = ['Schedule conflict', 'Found other care', 'Pro unavailable', 'Emergency', 'Other']
const LABEL: Record<string, string> = { on_my_way: 'Pro is on the way', arrived: 'Pro arrived', finished: 'Pro finished the visit', completed: 'Booking completed', cancelled: 'Booking cancelled', late_cancel: 'Cancelled late' }
const STEPS = ['Requested', 'Confirmed', 'On the way', 'Arrived', 'Finished']

function ics(b: any, who: string) {
  const f = (ms: number) => new Date(ms).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
  const s = Date.parse(b.start_time), e = b.end_time ? Date.parse(b.end_time) : s + 2 * 3600000
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Matcha Home//EN', 'BEGIN:VEVENT', `UID:${b.id}@matchahome`, `DTSTAMP:${f(Date.now())}`, `DTSTART:${f(s)}`, `DTEND:${f(e)}`, `SUMMARY:Matcha Home with ${who}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n')
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([body], { type: 'text/calendar' })); a.download = 'matcha-home-booking.ics'; a.click()
}

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>()
  const supabase = createClient()
  const [b, setB] = useState<any>(null)
  const [uid, setUid] = useState('')
  const [other, setOther] = useState<any>(null)
  const [events, setEvents] = useState<any[]>([])
  const [reviewed, setReviewed] = useState(false)
  const [inCircle, setInCircle] = useState(false)
  const [reason, setReason] = useState(REASONS[0])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const [loading, setLoading] = useState(true)
  const [shareUrl, setShareUrl] = useState('')
  const [emergency, setEmergency] = useState(false)

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    setUid(user.id)
    const { data: bk } = await supabase.from('bookings').select('*').eq('id', id).single()
    setB(bk)
    if (bk) {
      const oid = user.id === bk.pro_id ? bk.client_id : bk.pro_id
      const p = (await getPeople(supabase, [oid]))[oid]
      setOther(p ? { id: p.id, full_name: p.full_name } : null)
      const { data: ev } = await supabase.from('booking_events').select('*').eq('booking_id', String(id)).order('created_at')
      setEvents(ev || [])
      if (user.id === bk.client_id) {
        const { data: rvs } = await supabase.from('reviews').select('*').eq('booking_id', bk.id)
        setReviewed((rvs || []).some((r: any) => r.reviewer_id === user.id || r.client_id === user.id))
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
  async function share() {
    const { data, error } = await supabase.rpc('create_booking_share', { p_booking: String(id) })
    if (error || !data) { setMsg('Could not create a share link.'); return }
    const url = `${window.location.origin}/share/${data}`
    setShareUrl(url)
    try { if (navigator.share) await navigator.share({ title: 'My Matcha Home visit', text: 'Follow my booking', url }); else await navigator.clipboard.writeText(url) } catch {}
  }

  if (loading) return <div className="skeleton h-40 max-w-2xl mx-auto" />
  if (!b) return <p className="text-muted">Booking not found.</p>

  const isPro = uid === b.pro_id
  const start = Date.parse(b.start_time)
  const active = b.status === 'confirmed' || b.status === 'pending'
  const has = (t: string) => events.some(e => e.type === t)
  const step = b.status === 'pending' ? 0 : has('finished') || b.status === 'completed' ? 4 : has('arrived') ? 3 : has('on_my_way') ? 2 : 1
  const ended = ['cancelled', 'declined', 'expired'].includes(b.status)
  const late = start - Date.now() < FREE_CANCEL_HOURS * 3600000
  const hours = b.end_time ? Math.max(1, Math.round((Date.parse(b.end_time) - start) / 3600000)) : 2
  const card = 'bg-surface border border-line rounded-3xl p-6'
  const btn = 'bg-matcha text-matcha-foreground px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50'
  const btn2 = 'border border-line px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50'

  return (
    <div className="max-w-5xl mx-auto lg:grid lg:grid-cols-[1fr_380px] lg:gap-8 lg:items-start">
      <div className="space-y-5 min-w-0">
        <Link href="/dashboard/bookings" className="text-sm text-matcha font-medium">← Bookings</Link>
        <div className={card}>
          <div className="flex items-start justify-between gap-3">
            <div>
              <h1 className="text-2xl font-semibold">Booking with {other?.full_name || (isPro ? 'your client' : 'your Pro')}</h1>
              <p className="text-muted mt-1">{dayLabel(ymdInTz(start), ymdInTz(Date.now()))} · {formatTimeMs(start)}{b.end_time ? `–${formatTimeMs(Date.parse(b.end_time))}` : ''}{b.recurring || b.is_recurring ? ' · weekly' : ''}</p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-surface-subtle capitalize">{b.status.replace('_', ' ')}</span>
          </div>
          {!ended && (
            <ol className="mt-6 grid grid-cols-5 gap-1" aria-label="Booking progress">
              {STEPS.map((s, i) => (
                <li key={s} className="text-center"><div className={`h-1.5 rounded-full ${i <= step ? 'bg-matcha' : 'bg-line'}`} /><span className={`block mt-1.5 text-[11px] ${i <= step ? 'text-ink font-semibold' : 'text-muted'}`}>{s}</span></li>
              ))}
            </ol>
          )}
          <div className="flex flex-wrap gap-4 mt-5 text-sm font-semibold text-matcha">
            <Link href={`/dashboard/messages?with=${other?.id}`}>Message {other?.full_name?.split(' ')[0]}</Link>
            {!ended && <button onClick={() => ics(b, other?.full_name || 'Matcha Home')}>Add to calendar</button>}
            {!isPro && (ended || b.status === 'completed') && <Link href={`/dashboard/pro/${b.pro_id}?duration=${hours}`}>Book again</Link>}
          </div>
        </div>

        {isPro && b.status === 'confirmed' && (
          <div className={card}>
            <h2 className="font-semibold mb-1">Visit progress</h2>
            <p className="text-sm text-muted mb-3">Updates go to the family right away.</p>
            <div className="flex flex-wrap gap-2">
              <button disabled={busy || has('on_my_way')} onClick={() => run(() => supabase.rpc('booking_checkin', { p_booking: String(id), p_kind: 'on_my_way' }), 'Family notified.')} className={btn}>{has('on_my_way') ? 'On my way ✓' : "I'm on my way"}</button>
              <button disabled={busy || has('arrived')} onClick={() => run(() => supabase.rpc('booking_checkin', { p_booking: String(id), p_kind: 'arrived' }), 'Family notified.')} className={btn2}>{has('arrived') ? 'Arrived ✓' : "I've arrived"}</button>
              <button disabled={busy || !has('arrived') || has('finished')} onClick={() => run(() => supabase.rpc('booking_checkin', { p_booking: String(id), p_kind: 'finished' }), 'Family notified.')} className={btn2}>{has('finished') ? 'Finished ✓' : "I've finished"}</button>
            </div>
          </div>
        )}

        {b.status === 'confirmed' && start <= Date.now() && (
          <div className={card}><h2 className="font-semibold mb-1">Visit finished?</h2><p className="text-sm text-muted mb-3">Mark it complete so {isPro ? 'the family can leave a review' : 'you can review your Pro'}.</p>
            <button disabled={busy} onClick={() => run(() => supabase.rpc('complete_booking', { p_booking: String(id) }), 'Marked complete. Thank you!')} className={btn}>Mark complete</button></div>
        )}

        {!isPro && b.status === 'completed' && (
          <div className={`${card} space-y-5`}>
            {reviewed ? <p className="font-semibold text-matcha">Thanks for your review!</p> : <ReviewForm bookingId={String(b.id)} proId={b.pro_id} />}
            <div className="flex items-center justify-between gap-3 border-t border-line pt-4">
              <div><p className="font-semibold">Loved {other?.full_name?.split(' ')[0] || 'them'}?</p><p className="text-sm text-muted">Add to Your Circle to book again in two taps.</p></div>
              <CircleHeart proId={b.pro_id} initial={inCircle} />
            </div>
          </div>
        )}

        <div className={card}>
          <h2 className="font-semibold mb-3">Timeline</h2>
          {events.length === 0 ? <p className="text-sm text-muted">Nothing yet. Updates will appear here.</p> : (
            <ol className="space-y-2">{events.map(e => <li key={e.id} className="text-sm"><span className="font-medium">{LABEL[e.type] || e.type}</span><span className="text-muted"> · {formatTimeMs(Date.parse(e.created_at))}{e.note ? ` · ${e.note}` : ''}</span></li>)}</ol>
          )}
        </div>

        {active && (
          <div className={card}>
            <h2 className="font-semibold mb-1">Cancel this booking</h2>
            <p className="text-sm text-muted mb-1">{CANCEL_POLICY}</p>
            <CancelQuote bookingId={String(id)} emergency={emergency} onEmergency={setEmergency} />
            <div className="flex flex-wrap gap-2 mt-3">
              <select aria-label="Reason" value={reason} onChange={e => setReason(e.target.value)} className="border border-line bg-surface rounded-xl px-3 py-2 text-sm">{REASONS.map(r => <option key={r}>{r}</option>)}</select>
              <button disabled={busy} onClick={() => confirm('Cancel this booking?') && run(() => supabase.rpc('cancel_booking', { p_booking: String(id), p_reason: reason, p_emergency: emergency }), 'Booking cancelled.')} className="border border-red-300 text-red-700 px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50">Cancel booking</button>
            </div>
          </div>
        )}
        {!isPro && !ended && <DoorPin bookingId={String(id)} />}
        {isPro && b.status === 'confirmed' && <FamilyInfoCard bookingId={String(id)} />}
        {isPro && b.status === 'confirmed' && <SafetyCheckin bookingId={String(id)} />}
        <IntakeForm bookingId={String(id)} service={String(b.service || b.service_type || b.category || '')} canEdit={!isPro && !ended} />
        {!isPro && active && <BookingExtras bookingId={String(id)} proId={b.pro_id} services={[]} />}
        {!isPro && active && b.recurrence_group && <CancelSeriesButton group={String(b.recurrence_group)} />}
        {(b.status === 'confirmed' || b.status === 'completed') && <VisitFeed bookingId={String(id)} isPro={isPro} canPost={isPro && b.status === 'confirmed'} />}
        {msg && <p role="status" className="text-sm">{msg}</p>}
      </div>

      <aside className="space-y-5 mt-5 lg:mt-0 lg:sticky lg:top-24">
        {!ended && <AddressCard bookingId={String(id)} isPro={isPro} status={b.status} />}
        {!ended && (
          <div className={card}>
            <h2 className="font-semibold mb-1">Share this visit</h2>
            <p className="text-sm text-muted mb-3">Send a link to someone you trust. They see the Pro’s first name, the time and live progress. Never the address. The link expires after 2 days.</p>
            <button onClick={share} className={btn2}>Create share link</button>
            {shareUrl && <p className="text-xs text-muted mt-2 break-all">{shareUrl}</p>}
          </div>
        )}
        {b.status === 'confirmed' && <SosButton bookingId={String(id)} />}
        <EmergencyNote />
        {other && <SafetyActions userId={other.id} userName={other.full_name} bookingId={String(id)} />}
      </aside>
    </div>
  )
}
