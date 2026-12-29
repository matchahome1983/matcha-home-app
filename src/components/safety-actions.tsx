'use client'

import { useState } from 'react'
import { AlertTriangle, Ban, ShieldAlert } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { useToast } from '@/components/toast'

const CATEGORIES: [string, string][] = [
  ['safety', 'A safety concern'],
  ['behavior', 'Inappropriate behavior'],
  ['no_show', 'No-show or late'],
  ['fake_profile', 'Fake or misleading profile'],
  ['other', 'Something else'],
]

export function EmergencyNote() {
  return (
    <div className="flex items-start gap-2.5 text-sm bg-red-50 text-red-900 border border-red-200 rounded-2xl px-4 py-3 dark:bg-red-950/40 dark:text-red-200 dark:border-red-900/60">
      <AlertTriangle className="h-4 w-4 text-red-700 dark:text-red-300 shrink-0 mt-0.5" />
      <p>
        If someone is in immediate danger, call <strong>911</strong>. Reports to
        Matcha Home are reviewed by our team and are not an emergency line.
      </p>
    </div>
  )
}

export default function SafetyActions({
  userId,
  userName,
  bookingId,
}: {
  userId: string
  userName?: string
  bookingId?: string
}) {
  const [category, setCategory] = useState('safety')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [open, setOpen] = useState(false)
  const { confirm } = useToast()

  async function report() {
    setBusy(true)
    setMsg('')
    const { data, error } = await createClient().rpc('submit_report', {
      p_reported: userId,
      p_booking: bookingId ?? null,
      p_category: category,
      p_details: details,
    })
    setBusy(false)
    if (error || data !== 'ok') {
      setMsg('Could not send your report. Please try again.')
      return
    }
    setMsg('Thank you. Our team will review your report.')
    setDetails('')
    setOpen(false)
  }

  async function block() {
    if (
      !(await confirm(
        `Block ${
          userName || 'this person'
        }? You won't see each other in search or be able to book each other.`,
        { yes: 'Block', danger: true }
      ))
    )
      return
    const { data, error } = await createClient().rpc('block_user', {
      p_target: userId,
    })
    setMsg(
      error || data !== 'ok'
        ? 'Could not block. Please try again.'
        : 'Blocked. You will not see each other in search.'
    )
  }

  return (
    <section className="bg-surface border border-line rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-2 mb-1">
        <ShieldAlert className="h-4 w-4 text-matcha" />
        <h2 className="font-semibold text-base">Safety & trust</h2>
      </div>
      <p className="text-sm text-muted mb-4">
        See something wrong? Tell us, or block this {bookingId ? 'person' : 'Pro'}.
      </p>

      <div className="flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="px-4 h-10 rounded-full border border-line bg-surface hover:bg-surface-subtle text-xs sm:text-sm font-semibold transition"
        >
          Report a concern
        </button>
        <button
          type="button"
          onClick={block}
          className="inline-flex items-center gap-1.5 px-4 h-10 rounded-full border border-line bg-surface hover:bg-surface-subtle text-xs sm:text-sm font-semibold text-muted hover:text-ink transition"
        >
          <Ban className="h-3.5 w-3.5" />
          Block
        </button>
      </div>

      {open && (
        <div className="mt-4 pt-4 border-t border-line space-y-3">
          <EmergencyNote />
          <div>
            <label className="block text-sm font-medium mb-1.5" htmlFor="rc">
              What happened?
            </label>
            <select
              id="rc"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full h-11 border border-line bg-surface rounded-2xl px-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-matcha/30"
            >
              {CATEGORIES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            rows={3}
            maxLength={2000}
            aria-label="Details"
            placeholder="Please describe what happened. Do not include children's full names or addresses."
            className="w-full border border-line bg-surface-subtle/60 focus:bg-surface rounded-2xl p-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-matcha/30"
          />
          <button
            type="button"
            onClick={report}
            disabled={busy || !details.trim()}
            className="bg-matcha hover:opacity-95 text-matcha-foreground px-5 h-11 rounded-full text-sm font-semibold disabled:opacity-50 transition"
          >
            {busy ? 'Sending…' : 'Send report'}
          </button>
        </div>
      )}

      {msg && (
        <p role="status" className="text-sm text-ink font-medium mt-3">
          {msg}
        </p>
      )}
    </section>
  )
}