'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

export default function ResetPasswordPage() {
  const supabase = createClient()
  const router = useRouter()
  const [pw, setPw] = useState('')
  const [pw2, setPw2] = useState('')
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (pw.length < 8) { setMsg('Use at least 8 characters.'); return }
    if (pw !== pw2) { setMsg('The two passwords do not match.'); return }
    setBusy(true); setMsg('')
    const { error } = await supabase.auth.updateUser({ password: pw })
    setBusy(false)
    if (error) setMsg('That link may have expired. Go back to Log in and tap "Forgot password" again.')
    else router.push('/dashboard')
  }
  const input = 'w-full border border-[#e8e0d5] rounded-xl px-4 py-3 text-base'
  return (
    <div className="min-h-screen bg-[#fbf8f3] flex items-center justify-center p-4">
      <form onSubmit={save} className="bg-white rounded-3xl p-8 shadow-sm border border-[#f0ebe3] w-full max-w-md space-y-4">
        <h1 className="text-2xl font-semibold">Choose a new password</h1>
        <input className={input} type="password" placeholder="New password" aria-label="New password" autoComplete="new-password" value={pw} onChange={e => setPw(e.target.value)} />
        <input className={input} type="password" placeholder="Confirm new password" aria-label="Confirm new password" autoComplete="new-password" value={pw2} onChange={e => setPw2(e.target.value)} />
        {msg && <p role="alert" className="text-sm text-red-700">{msg}</p>}
        <button disabled={busy} className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl font-medium disabled:opacity-50">{busy ? 'Saving...' : 'Save password'}</button>
      </form>
    </div>
  )
}
