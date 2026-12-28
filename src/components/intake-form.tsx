'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
// Edit the questions here, or move them into the vertical config later.
export const INTAKE: Record<string, string[]> = {
  childcare: ['Allergies or medical needs?', 'Bedtime and meal routine?', 'Screen time rules?', 'Anything that helps when they are upset?'],
  parent_support: ['What does your parent enjoy (games, music, walks)?', 'Anything that is not okay to do?', 'Who should we call if you cannot be reached?'],
  pet_sitting: ['Feeding amounts and times?', 'Medications?', 'Any fears or behavior to know about?'],
  dog_walking: ['Leash and route preferences?', 'Does your dog pull or react to other dogs?'],
  house_sitting: ['Alarm and door instructions?', 'Plants, mail and trash day?'],
  overnight_care: ['Evening and morning routine?', 'Where is everything the Pro may need?'],
}
/** Family fills this once per booking; both people can read it. */
export default function IntakeForm({ bookingId, service, canEdit }: { bookingId: string; service: string; canEdit: boolean }) {
  const supabase = createClient(); const qs = INTAKE[service] || []
  const [a, setA] = useState<Record<string, string>>({}); const [msg, setMsg] = useState('')
  useEffect(() => { supabase.from('booking_intake').select('answers').eq('booking_id', bookingId).maybeSingle().then(({ data }) => data && setA(data.answers || {})) }, [bookingId]) // eslint-disable-line
  if (!qs.length) return null
  if (!canEdit && !Object.values(a).some(Boolean)) return null
  async function save() { const { error } = await supabase.from('booking_intake').upsert({ booking_id: bookingId, answers: a, updated_at: new Date().toISOString() }); setMsg(error ? error.message : 'Saved.') }
  return (
    <section className="bg-surface border border-line rounded-2xl p-5 my-4 space-y-3">
      <h2 className="font-semibold">A few details for this visit</h2>
      {qs.map((q) => canEdit
        ? <label key={q} className="block text-sm">{q}<textarea rows={2} className="w-full border border-line rounded-xl px-3 py-2 bg-surface mt-1" value={a[q] || ''} onChange={(e) => setA({ ...a, [q]: e.target.value })} /></label>
        : a[q] ? <div key={q} className="text-sm"><p className="text-muted">{q}</p><p>{a[q]}</p></div> : null)}
      {canEdit && <button onClick={save} className="bg-matcha text-matcha-foreground rounded-full px-5 py-2 text-sm font-semibold">Save</button>}{msg && <span className="text-sm ml-3" role="status">{msg}</span>}
    </section>
  )
}
