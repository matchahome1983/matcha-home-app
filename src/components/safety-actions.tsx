'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const CATEGORIES: [string, string][] = [
  ['safety', 'A safety concern'], ['behavior', 'Inappropriate behavior'], ['no_show', 'No-show or late'],
  ['fake_profile', 'Fake or misleading profile'], ['other', 'Something else'],
]

export function EmergencyNote() {
  return (
    <p className="text-sm bg-red-50 text-red-800 border border-red-100 rounded-xl px-3 py-2">
      If someone is in immediate danger, call <strong>911</strong>. Reports to Matcha Home are reviewed by our team and are not an emergency line.
    </p>
  )
}

// Report + block, for a Pro's page or a booking.
export default function SafetyActions({ userId, userName, bookingId }: { userId: string; userName?: string; bookingId?: string }) {
  const [category, setCategory] = useState('safety')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [open, setOpen] = useState(false)

  async function report() {
    setBusy(true); setMsg('')
    const { data, error } = await createClient().rpc('submit_report', { p_reported: userId, p_booking: bookingId ?? null, p_category: category, p_details: details })
    setBusy(false)
    if (error || data !== 'ok') { setMsg('Could not send your report. Please try again.'); return }
    setMsg('Thank you. Our team will review your report.'); setDetails(''); setOpen(false)
  }
  async function block() {
    if (!confirm(`Block ${userName || 'this person'}? You won't see each other in search or be able to book each other.`)) return
    const { data, error } = await createClient().rpc('block_user', { p_target: userId })
    setMsg(error || data !== 'ok' ? 'Could not block. Please try again.' : 'Blocked. You will not see each other in search.')
  }

  return (
    <div className="mt-6 bg-white border border-[#f0ebe3] rounded-2xl p-5">
      <h2 className="font-semibold mb-1">Safety</h2>
      <p className="text-sm text-gray-600 mb-3">See something wrong? Tell us, or block this {bookingId ? 'person' : 'Pro'}.</p>
      <div className="flex flex-wrap gap-2">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="border border-[#f0ebe3] px-4 py-2 rounded-xl text-sm font-medium">Report a concern</button>
        <button onClick={block} className="border border-[#f0ebe3] px-4 py-2 rounded-xl text-sm font-medium">Block</button>
      </div>
      {open && (
        <div className="mt-4 space-y-3">
          <EmergencyNote />
          <label className="block text-sm font-medium" htmlFor="rc">What happened?</label>
          <select id="rc" value={category} onChange={e => setCategory(e.target.value)} className="w-full border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm">
            {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
          <textarea value={details} onChange={e => setDetails(e.target.value)} rows={3} maxLength={2000} aria-label="Details"
            placeholder="Please describe what happened. Do not include children's full names or addresses."
            className="w-full border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm" />
          <button onClick={report} disabled={busy || !details.trim()} className="bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50">
            {busy ? 'Sending...' : 'Send report'}
          </button>
        </div>
      )}
      {msg && <p role="status" className="text-sm text-gray-700 mt-3">{msg}</p>}
    </div>
  )
}
