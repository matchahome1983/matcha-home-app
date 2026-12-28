'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
/** For the Pro of a confirmed booking: emergency contact, allergies, routines, house notes. */
export default function FamilyInfoCard({ bookingId }: { bookingId: string }) {
  const [f, setF] = useState<any>(null)
  useEffect(() => { createClient().rpc('booking_family_info', { p_booking: bookingId }).then(({ data }) => setF(Array.isArray(data) ? data[0] : data)) }, [bookingId])
  if (!f) return null
  const list = (a: any[]) => (Array.isArray(a) ? a.map((x) => [x.name, x.age ?? x.notes].filter(Boolean).join(' ')).filter(Boolean).join(', ') : '')
  const rows: [string, string][] = [['Emergency contact', [f.emergency_name, f.emergency_phone].filter(Boolean).join(' · ')], ['Children', list(f.kids)], ['Pets', list(f.pets)], ['Allergies', f.allergies || ''], ['Routines', f.routines || ''], ['House notes', f.house_notes || '']]
  const shown = rows.filter(([, v]) => v)
  if (!shown.length) return null
  return (
    <section className="bg-surface border border-line rounded-2xl p-5 my-4">
      <h2 className="font-semibold mb-3">Good to know for this visit</h2>
      <dl className="text-sm space-y-2">{shown.map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd>{k === 'Emergency contact' && f.emergency_phone ? <a className="underline" href={`tel:${f.emergency_phone}`}>{v}</a> : v}</dd></div>)}</dl>
      <p className="text-xs text-muted mt-3">Private to this booking. Please do not share it.</p>
    </section>
  )
}
