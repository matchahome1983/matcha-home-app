'use client'

import Logo from '@/components/logo'
import { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { applyProfileFromMetadata } from '@/lib/profile-setup'

const SITE = 'https://matchahome-home.github.io/matchahome'
const input = 'w-full border border-line rounded-xl px-4 py-3 text-base bg-surface focus:border-matcha focus:outline-none'

export default function AuthForm({ initialMode }: { initialMode: 'login' | 'signup' }) {
  const supabase = createClient()
  const router = useRouter()
  const [mode, setMode] = useState(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [fullName, setFullName] = useState('')
  const [city, setCity] = useState('')
  const [phone, setPhone] = useState('')
  const [role, setRole] = useState<'client' | 'pro'>('client')
  const [referral, setReferral] = useState('')
  const [photo, setPhoto] = useState<File | null>(null)
  const [terms, setTerms] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    const p = new URLSearchParams(window.location.search)
    if (p.get('ref')) setReferral(p.get('ref')!.toUpperCase())
    if (p.get('role') === 'pro') setRole('pro')
    const nx = p.get('next')
    if (nx && /^\/dashboard\/pro\/[0-9a-f-]{36}$/.test(nx)) { try { localStorage.setItem('mh_next', nx) } catch {} }
  }, [])

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true); setError(''); setNotice('')
    try {
      if (mode === 'login') {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password })
        if (err) { setError(err.message === 'Invalid login credentials' ? 'That email and password do not match. Try again or reset your password.' : err.message); return }
        router.push('/dashboard'); router.refresh(); return
      }
      if (password.length < 8) { setError('Please use a password with at least 8 characters.'); return }
      if (!terms) { setError('Please accept the Terms and Privacy Policy to continue.'); return }
      const { data, error: err } = await supabase.auth.signUp({
        email, password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: { full_name: fullName.trim(), city: city.trim(), phone: phone.trim(), role, referral_code: referral.trim(), terms_accepted_at: new Date().toISOString() },
        },
      })
      if (err) { setError(err.message); return }
      if (data.user && data.user.identities?.length === 0) { setError('An account with this email already exists. Please log in.'); setMode('login'); return }
      if (data.session && data.user) {
        let avatar: string | null = null
        if (photo) {
          const path = `${data.user.id}/avatar.jpg`
          const { error: up } = await supabase.storage.from('avatars').upload(path, photo, { upsert: true, contentType: photo.type })
          if (!up) avatar = supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl
        }
        await applyProfileFromMetadata(supabase, data.user, avatar)
        router.push(role === 'pro' ? '/onboarding' : '/onboarding/client'); return
      }
      setNotice('Check your email and tap the confirmation link, then log in. Your details are saved.')
    } catch { setError('Something went wrong. Please try again.') }
    finally { setLoading(false) }
  }

  async function forgot() {
    if (!email) { setError('Enter your email above first, then tap "Forgot password".'); return }
    setError('')
    const { error: err } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` })
    if (err) setError(err.message); else setNotice('If that email has an account, a reset link is on its way.')
  }

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-2">
      <aside className="hidden lg:flex flex-col justify-between bg-gradient-to-br from-matcha to-matcha-strong text-white p-12">
        <a href={SITE}>
          <Image 
            src="/logo-white.png" 
            alt="Matcha Home" 
            width={180} 
            height={46} 
            className="h-11 w-auto" 
            priority 
          />
        </a>
        <div>
          <h2 className="text-4xl font-semibold leading-tight max-w-md">Flexible help for the whole house</h2>
          <ul className="mt-8 space-y-4 text-white/90 max-w-md">
            <li>✓ Trusted local Pros for childcare, home help, and errands</li>
            <li>✓ See real openings and book in a few taps</li>
            <li>✓ Build a Circle of favorites and share them with neighbors</li>
          </ul>
        </div>
        <p className="text-sm text-white/70">Launching in Granite Bay, CA</p>
      </aside>

      <main className="flex items-center justify-center p-4 sm:p-8">
        <div className="w-full max-w-md">
          <a href={SITE} className="lg:hidden block mb-6 text-center">
            <Logo className="h-10 mx-auto" />
          </a>
          <div className="bg-surface rounded-3xl p-6 sm:p-8 shadow-sm border border-line">
            <div role="tablist" className="grid grid-cols-2 bg-surface-subtle rounded-xl p-1 mb-6">
              {(['login', 'signup'] as const).map(m => (
                <button key={m} role="tab" aria-selected={mode === m} type="button" onClick={() => { setMode(m); setError(''); setNotice('') }}
                  className={`py-2.5 rounded-lg text-sm font-medium ${mode === m ? 'bg-surface shadow-sm text-ink' : 'text-muted'}`}>
                  {m === 'login' ? 'Log in' : 'Sign up'}
                </button>
              ))}
            </div>
            <h1 className="text-2xl font-semibold mb-1">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h1>
            <p className="text-sm text-muted mb-6">{mode === 'login' ? 'Log in to find help or manage your bookings.' : 'It’s free to join. Messaging and booking cost nothing.'}</p>

            <form onSubmit={submit} className="space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="I want to">
                  {([['client', 'Find help'], ['pro', 'Offer help']] as const).map(([v, l]) => (
                    <button key={v} type="button" role="radio" aria-checked={role === v} onClick={() => setRole(v)}
                      className={`py-3 rounded-xl text-sm font-medium border ${role === v ? 'bg-matcha text-matcha-foreground border-matcha' : 'border-line text-muted'}`}>{l}</button>
                  ))}
                </div>
              )}
              {mode === 'signup' && <input className={input} placeholder="Full name" aria-label="Full name" autoComplete="name" required value={fullName} onChange={e => setFullName(e.target.value)} />}
              <input className={input} type="email" placeholder="Email" aria-label="Email" autoComplete="email" required value={email} onChange={e => setEmail(e.target.value)} />
              <div className="relative">
                <input className={`${input} pr-16`} type={show ? 'text' : 'password'} placeholder="Password" aria-label="Password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required value={password} onChange={e => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted px-2" aria-label={show ? 'Hide password' : 'Show password'}>{show ? 'Hide' : 'Show'}</button>
              </div>
              {mode === 'login' && <button type="button" onClick={forgot} className="text-sm text-matcha hover:underline">Forgot password?</button>}
              {mode === 'signup' && (
                <>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input className={input} placeholder="City" aria-label="City" required value={city} onChange={e => setCity(e.target.value)} />
                    <input className={input} type="tel" placeholder="Phone (optional)" aria-label="Phone" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} />
                  </div>
                  <details className="text-sm" open={!!referral}>
                    <summary className="cursor-pointer text-matcha">Have a referral code or a profile photo?</summary>
                    <div className="mt-3 space-y-3">
                      <input className={input} placeholder="Referral code" aria-label="Referral code" value={referral} onChange={e => setReferral(e.target.value.toUpperCase())} />
                      <label className="block text-muted">Profile photo (optional)<input type="file" accept="image/*" className="block mt-1 text-sm" onChange={e => { const f0 = e.target.files?.[0]; if (f0 && (f0.size > 5 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(f0.type))) { setError('Profile photo must be a JPG, PNG or WebP under 5 MB.'); e.target.value = ''; setPhoto(null); return } setPhoto(f0 || null) }} /></label>
                    </div>
                  </details>
                  <label className="flex items-start gap-2 text-sm text-muted">
                    <input type="checkbox" className="mt-1" checked={terms} onChange={e => setTerms(e.target.checked)} />
                    <span>I agree to the <a className="text-matcha underline" href={`${SITE}/terms.html`} target="_blank" rel="noreferrer">Terms</a> and <a className="text-matcha underline" href={`${SITE}/privacy.html`} target="_blank" rel="noreferrer">Privacy Policy</a>.</span>
                  </label>
                </>
              )}
              {error && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2">{error}</p>}
              {notice && <p role="status" className="text-sm text-green-800 bg-green-50 rounded-xl px-3 py-2">{notice}</p>}
              <button type="submit" disabled={loading} className="w-full bg-matcha hover:bg-matcha-strong text-matcha-foreground py-3 rounded-xl text-base font-medium disabled:opacity-50">
                {loading ? 'Please wait...' : mode === 'login' ? 'Log in' : 'Create account'}
              </button>
            </form>
          </div>
          <p className="text-center text-xs text-muted mt-6">Pros are independent contractors. <Link href={SITE} className="underline">Back to Matcha Home</Link></p>
        </div>
      </main>
    </div>
  )
}




