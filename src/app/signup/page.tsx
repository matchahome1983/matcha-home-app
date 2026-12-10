'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function SignupPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [referralCode, setReferralCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const supabase = createClient()

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { full_name: fullName }
      }
    })

    if (error) {
      setMessage(error.message)
      setLoading(false)
      return
    }

    // Optional: save referral code if provided
    if (data.user && referralCode.trim()) {
      await supabase
        .from('profiles')
        .update({ referred_by_code: referralCode.trim().toUpperCase() })
        .eq('id', data.user.id)
    }

    setLoading(false)
    setMessage('Check your email to confirm your account.')
    // router.push('/onboarding')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fbf8f3] px-4">
      <div className="w-full max-w-md bg-white border border-[#f0ebe3] rounded-2xl p-8">
        <h1 className="text-2xl font-semibold mb-6 text-center">Create your account</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            placeholder="Full name"
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3"
            required
          />
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3"
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3"
            required
          />
          <input
            type="text"
            placeholder="Referral code (optional)"
            value={referralCode}
            onChange={e => setReferralCode(e.target.value)}
            className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl font-medium disabled:opacity-50"
          >
            {loading ? 'Creating account…' : 'Sign up'}
          </button>
        </form>
        {message && <p className="mt-4 text-sm text-center text-gray-600">{message}</p>}
        <p className="mt-6 text-center text-sm text-gray-600">
          Already have an account?{' '}
          <Link href="/login" className="text-[#5c7d4e] font-medium">Log in</Link>
        </p>
      </div>
    </div>
  )
}