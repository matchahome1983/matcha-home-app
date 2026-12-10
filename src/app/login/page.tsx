'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    const supabase = createClient()
    const { error } = await supabase.auth.signInWithPassword({ email, password })

    setLoading(false)
    if (error) setMessage(error.message)
    else router.push('/dashboard')
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#fbf8f3] px-4">
      <div className="w-full max-w-md bg-white border border-[#f0ebe3] rounded-2xl p-8">
        <h1 className="text-2xl font-semibold mb-6 text-center">Log in</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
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
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl font-medium disabled:opacity-50"
          >
            {loading ? 'Logging in…' : 'Log in'}
          </button>
        </form>
        {message && <p className="mt-4 text-sm text-red-600 text-center">{message}</p>}
        <p className="mt-6 text-center text-sm text-gray-600">
          Don’t have an account?{' '}
          <Link href="/signup" className="text-[#5c7d4e] font-medium">Sign up</Link>
        </p>
      </div>
    </div>
  )
}