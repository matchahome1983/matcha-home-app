'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { PLAN_FEATURES, PLUS_PRICE_MONTHLY, PLUS_PRICE_YEARLY, REFERRAL_REWARD_DAYS, hasPlus, isPaused } from '@/lib/plans'
import { Theme, applyTheme, getStoredTheme } from '@/lib/theme'

const card = 'bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3]'
const btn = 'bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50'
const btn2 = 'border border-[#f0ebe3] px-4 py-2 rounded-xl text-sm font-medium'

async function me() {
  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { supabase, profile: null as any }
  const { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
  return { supabase, profile: data as any }
}

export function AppearanceCard() {
  const [theme, setTheme] = useState<Theme>('system')
  useEffect(() => setTheme(getStoredTheme()), [])
  const opts: [Theme, string][] = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Match my device']]
  return (
    <div className={card}>
      <h2 className="font-semibold mb-1">Appearance</h2>
      <p className="text-sm text-gray-600 mb-4">Choose how Matcha Home looks.</p>
      <div className="flex flex-wrap gap-2">
        {opts.map(([v, label]) => (
          <button key={v} aria-pressed={theme === v} onClick={() => { setTheme(v); applyTheme(v) }}
            className={`px-4 py-2 rounded-full text-sm border ${theme === v ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]' : 'border-[#f0ebe3]'}`}>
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
      if (profile.plan !== 'plus' && profile.trial_ends_at) setUntil(new Date(profile.trial_ends_at).toLocaleDateString())
    })
  }, [])
  return (
    <div className={card}>
      <h2 className="font-semibold mb-1">Your plan: {plus ? 'Plus' : 'Lite'}</h2>
      {plus && until && <p className="text-sm text-gray-600 mb-3">Your free Plus is active through {until}.</p>}
      <ul className="text-sm text-gray-600 mb-4 space-y-1">
        {(plus ? PLAN_FEATURES.plus : PLAN_FEATURES.lite).map(f => <li key={f}>✓ {f}</li>)}
      </ul>
      {!plus && (
        <>
          <p className="text-sm mb-3">Plus is ${PLUS_PRICE_MONTHLY}/month or ${PLUS_PRICE_YEARLY}/year.</p>
          <button className={btn} onClick={() => {
            // TO CONNECT PAYMENTS LATER (e.g. Stripe): replace this onClick with a server action that
            // creates a Stripe Checkout session for the Plus price and redirects to its URL. A Stripe
            // webhook then sets profiles.plan = 'plus'.
            setMsg('Online payments are not live yet. Early adopters get 60 days of Plus free.')
          }}>Upgrade to Plus</button>
          {msg && <p className="text-sm text-gray-600 mt-3">{msg}</p>}
        </>
      )}
    </div>
  )
}

export function ReferralCard() {
  const [code, setCode] = useState('')
  const [joined, setJoined] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const link = code ? `https://matchahome-home.github.io/matchahome/?ref=${code}` : ''
  useEffect(() => {
    me().then(async ({ supabase, profile }) => {
      if (!profile) return
      setCode(profile.referral_code || '')
      const { count, error } = await supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('referred_by', profile.id)
      if (!error) setJoined(count ?? 0)
    })
  }, [])
  async function copy() { try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {} }
  async function share() { try { await navigator.share({ title: 'Matcha Home', text: 'Try Matcha Home for flexible help at home.', url: link }) } catch {} }
  return (
    <div className={card}>
      <h2 className="font-semibold mb-1">Share Matcha Home, get a free month</h2>
      <p className="text-sm text-gray-600 mb-4">
        Earn {REFERRAL_REWARD_DAYS} days of Plus when someone you refer books their first Pro or completes their first job.
      </p>
      {code ? (
        <>
          <div className="flex gap-2 mb-3">
            <input readOnly value={link} aria-label="Your referral link" className="flex-1 min-w-0 border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm" />
            <button onClick={copy} className={btn}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
          {typeof navigator !== 'undefined' && 'share' in navigator && <button onClick={share} className={`${btn2} mb-3`}>Share…</button>}
          <p className="text-xs text-gray-500">Your code: {code}{joined != null ? ` · ${joined} joined` : ''}</p>
        </>
      ) : <p className="text-sm text-gray-500">Your link will appear here shortly.</p>}
    </div>
  )
}

export function PauseCard() {
  const [paused, setPaused] = useState(false)
  const [resumeOn, setResumeOn] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  useEffect(() => { me().then(({ profile }) => { if (profile) { setPaused(isPaused(profile)); setResumeOn(profile.resume_on || '') } }) }, [])
  async function run(next: boolean) {
    setBusy(true); setMsg('')
    const { data, error } = await createClient().rpc('set_pause', { p_paused: next, p_resume_on: next && resumeOn ? resumeOn : null })
    if (error || data === 'auth') setMsg('Something went wrong. Please try again.')
    else if (data === 'has_bookings') setMsg('You have upcoming bookings. Finish or cancel them first, then you can pause.')
    else { setPaused(next); if (!next) setResumeOn('') }
    setBusy(false)
  }
  return (
    <div className={card}>
      <h2 className="font-semibold mb-1">Pause account</h2>
      <p className="text-sm text-gray-600 mb-4">Need a break? Pausing hides you from search and stops new bookings. Your profile, reviews, and Circle stay safe, and you can resume any time.</p>
      {paused ? (
        <>
          <p className="text-sm font-medium text-amber-800 bg-amber-50 rounded-xl px-3 py-2 mb-3">Your account is paused{resumeOn ? ` until ${resumeOn}` : ''}.</p>
          <button onClick={() => run(false)} disabled={busy} className={btn}>{busy ? 'Resuming...' : 'Resume account'}</button>
        </>
      ) : (
        <>
          <label className="block text-xs text-gray-500 mb-1">Resume on (optional)</label>
          <input type="date" value={resumeOn} min={new Date().toISOString().slice(0, 10)} onChange={e => setResumeOn(e.target.value)} className="border border-[#f0ebe3] rounded-xl px-3 py-2 text-sm mb-3 block" />
          <button onClick={() => run(true)} disabled={busy} className={btn2}>{busy ? 'Pausing...' : 'Pause my account'}</button>
        </>
      )}
      {msg && <p role="alert" className="text-sm text-red-700 mt-3">{msg}</p>}
    </div>
  )
}
