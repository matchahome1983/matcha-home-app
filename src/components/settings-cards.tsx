// src/components/settings-cards.tsx
'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import {
  PLAN_FEATURES,
  PLUS_PRICE_MONTHLY,
  PLUS_PRICE_YEARLY,
  REFERRAL_REWARD_DAYS,
  hasPlus,
  isPaused,
} from '@/lib/plans'
import { Theme, applyTheme, getStoredTheme } from '@/lib/theme'

const card = 'bg-surface rounded-3xl p-6 border border-line shadow-xs'
const btn =
  'bg-matcha hover:opacity-95 text-matcha-foreground px-5 h-10 rounded-full text-xs sm:text-sm font-semibold disabled:opacity-50 transition inline-flex items-center justify-center'
const btn2 =
  'border border-line bg-surface hover:bg-surface-subtle text-ink px-4 h-10 rounded-full text-xs sm:text-sm font-semibold transition inline-flex items-center justify-center'

async function me() {
  const supabase = createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return { supabase, profile: null as any }
  const { data } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()
  return { supabase, profile: data as any }
}

export function AppearanceCard() {
  const [theme, setTheme] = useState<Theme>('system')
  useEffect(() => setTheme(getStoredTheme()), [])
  const opts: [Theme, string][] = [
    ['light', 'Light'],
    ['dark', 'Dark'],
    ['system', 'Match my device'],
  ]
  return (
    <div className={card}>
      <h2 className="font-serif text-lg font-semibold mb-1">Appearance</h2>
      <p className="text-sm text-muted mb-4">Choose how Matcha Home looks.</p>
      <div className="flex flex-wrap gap-2">
        {opts.map(([v, label]) => (
          <button
            key={v}
            type="button"
            aria-pressed={theme === v}
            onClick={() => {
              setTheme(v)
              applyTheme(v)
            }}
            className={`px-4 h-10 rounded-full text-xs sm:text-sm font-semibold border transition ${
              theme === v
                ? 'bg-matcha text-matcha-foreground border-matcha'
                : 'bg-surface border-line text-ink hover:bg-surface-subtle'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function PlanCard() {
  const [plus, setPlus] = useState(false)
  const [until, setUntil] = useState('')
  const [msg, setMsg] = useState('')
  useEffect(() => {
    me().then(({ profile }) => {
      if (!profile) return
      setPlus(hasPlus(profile))
      if (profile.plan !== 'plus' && profile.trial_ends_at)
        setUntil(new Date(profile.trial_ends_at).toLocaleDateString())
    })
  }, [])
  return (
    <div className={card}>
      <h2 className="font-serif text-lg font-semibold mb-1">
        Your plan: {plus ? 'Plus' : 'Lite'}
      </h2>
      {plus && until && (
        <p className="text-sm text-muted mb-3">
          Your free Plus is active through {until}.
        </p>
      )}
      <ul className="text-sm text-muted mb-4 space-y-1.5">
        {(plus ? PLAN_FEATURES.plus : PLAN_FEATURES.lite).map((f) => (
          <li key={f} className="text-ink">
            ✓ <span className="text-muted">{f}</span>
          </li>
        ))}
      </ul>
      {!plus && (
        <>
          <p className="text-sm mb-3 tabular-nums">
            Plus is ${PLUS_PRICE_MONTHLY}/month or ${PLUS_PRICE_YEARLY}/year.
          </p>
          <button
            type="button"
            className={btn}
            onClick={() => {
              setMsg(
                'Online payments are not live yet. Early adopters get 60 days of Plus free.'
              )
            }}
          >
            Upgrade to Plus
          </button>
          {msg && <p className="text-sm text-muted mt-3">{msg}</p>}
        </>
      )}
    </div>
  )
}

export function ReferralCard() {
  const [code, setCode] = useState('')
  const [joined, setJoined] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const link = code
    ? `https://matchahome-home.github.io/matchahome/?ref=${code}`
    : ''
  useEffect(() => {
    me().then(async ({ supabase, profile }) => {
      if (!profile) return
      setCode(profile.referral_code || '')
      // A database function counts friends who joined, so the count stays right even though other people's profiles are private.
      const r = await supabase.rpc('my_referral_counts')
      if (!r.error && r.data) { setJoined(Number((r.data as any).joined) || 0); return }
      const { count, error } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .eq('referred_by', profile.id)
      if (!error) setJoined(count ?? 0)
    })
  }, [])

  async function copy() {
    try {
      await navigator.clipboard.writeText(link)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  async function share() {
    try {
      await navigator.share({
        title: 'Matcha Home',
        text: 'Try Matcha Home for flexible help at home.',
        url: link,
      })
    } catch {}
  }

  return (
    <div className={card}>
      <h2 className="font-serif text-lg font-semibold mb-1">
        Share Matcha Home, get a free month
      </h2>
      <p className="text-sm text-muted mb-4">
        Earn {REFERRAL_REWARD_DAYS} days of Plus when someone you refer books
        their first Pro or completes their first job.
      </p>
      {code ? (
        <>
          <div className="flex gap-2 mb-3">
            <input
              readOnly
              value={link}
              aria-label="Your referral link"
              className="flex-1 min-w-0 h-10 border border-line bg-surface-subtle rounded-2xl px-3.5 text-xs sm:text-sm"
            />
            <button type="button" onClick={copy} className={btn}>
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
          {typeof navigator !== 'undefined' && 'share' in navigator && (
            <button type="button" onClick={share} className={`${btn2} mb-3`}>
              Share…
            </button>
          )}
          <p className="text-xs text-muted tabular-nums">
            Your code: {code}
            {joined != null ? ` · ${joined} joined` : ''}
          </p>
        </>
      ) : (
        <p className="text-sm text-muted">Your link will appear here shortly.</p>
      )}
    </div>
  )
}

export function PauseCard() {
  const [paused, setPaused] = useState(false)
  const [resumeOn, setResumeOn] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')

  useEffect(() => {
    me().then(({ profile }) => {
      if (profile) {
        setPaused(isPaused(profile))
        setResumeOn(profile.resume_on || '')
      }
    })
  }, [])

  async function run(next: boolean) {
    setBusy(true)
    setMsg('')
    const { data, error } = await createClient().rpc('set_pause', {
      p_paused: next,
      p_resume_on: next && resumeOn ? resumeOn : null,
    })
    if (error || data === 'auth') setMsg('Something went wrong. Please try again.')
    else if (data === 'has_bookings')
      setMsg(
        'You have upcoming bookings. Finish or cancel them first, then you can pause.'
      )
    else {
      setPaused(next)
      if (!next) setResumeOn('')
    }
    setBusy(false)
  }

  return (
    <div className={card}>
      <h2 className="font-serif text-lg font-semibold mb-1">Pause account</h2>
      <p className="text-sm text-muted mb-4 leading-relaxed">
        Need a break? Pausing hides you from search and stops new bookings. Your
        profile, reviews, and Circle stay safe, and you can resume any time.
      </p>
      {paused ? (
        <>
          <p className="text-sm font-medium text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-2.5 mb-3">
            Your account is paused{resumeOn ? ` until ${resumeOn}` : ''}.
          </p>
          <button
            type="button"
            onClick={() => run(false)}
            disabled={busy}
            className={btn}
          >
            {busy ? 'Resuming…' : 'Resume account'}
          </button>
        </>
      ) : (
        <>
          <label className="block text-xs font-medium text-muted mb-1.5">
            Resume on (optional)
          </label>
          <input
            type="date"
            value={resumeOn}
            min={new Date().toISOString().slice(0, 10)}
            onChange={(e) => setResumeOn(e.target.value)}
            className="h-10 border border-line bg-surface rounded-2xl px-3.5 text-sm mb-3 block"
          />
          <button
            type="button"
            onClick={() => run(true)}
            disabled={busy}
            className={btn2}
          >
            {busy ? 'Pausing…' : 'Pause my account'}
          </button>
        </>
      )}
      {msg && (
        <p role="alert" className="text-sm text-red-700 mt-3">
          {msg}
        </p>
      )}
    </div>
  )
}
// Email notifications on or off (the emails themselves are sent by the send-notification-email function)
export function NotificationPrefsCard() {
  const [on, setOn] = useState(true)
  const [saved, setSaved] = useState(false)
  useEffect(() => { me().then(({ profile }) => { if (profile && profile.email_notifications === false) setOn(false) }) }, [])
  async function toggle(v: boolean) {
    setOn(v); setSaved(false)
    const { supabase, profile } = await me()
    if (profile) { await supabase.from('profiles').update({ email_notifications: v }).eq('id', profile.id); setSaved(true) }
  }
  return (
    <div className={card}>
      <h2 className="font-semibold mb-1">Email notifications</h2>
      <p className="text-sm text-muted mb-4">Get an email when you have a new request, a confirmation, a message about a booking, or an arrival update.</p>
      <label className="flex items-center gap-3 text-sm font-medium"><input type="checkbox" checked={on} onChange={e => toggle(e.target.checked)} className="w-4 h-4" />Send me emails</label>
      {saved && <p role="status" className="text-xs text-muted mt-2">Saved.</p>}
    </div>
  )
}
