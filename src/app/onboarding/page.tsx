'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function OnboardingPage() {
  const [role, setRole] = useState<'client' | 'pro' | null>(null)
  const [availableNow, setAvailableNow] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function continueOnboarding() {
    if (!role) return
    setLoading(true)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    await supabase
      .from('profiles')
      .update({
        role,
        available_now: role === 'pro' ? availableNow : false
      })
      .eq('id', user.id)

    setLoading(false)
    router.push(role === 'pro' ? '/onboarding/pro' : '/onboarding/client')
  }

  return (
    <div className="min-h-screen bg-[#fbf8f3] flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-white border rounded-2xl p-8 text-center">
        <h1 className="text-2xl font-semibold mb-6">Welcome to Matcha Home</h1>
        <p className="text-gray-600 mb-8">Are you looking for help or offering help?</p>

        <div className="space-y-3 mb-8">
          <button
            onClick={() => setRole('client')}
            className={`w-full py-3 rounded-xl border ${role === 'client' ? 'bg-[#5c7d4e] text-white' : 'border-[#f0ebe3]'}`}
          >
            I need help
          </button>
          <button
            onClick={() => setRole('pro')}
            className={`w-full py-3 rounded-xl border ${role === 'pro' ? 'bg-[#5c7d4e] text-white' : 'border-[#f0ebe3]'}`}
          >
            I want to be a Pro
          </button>
        </div>

        {role === 'pro' && (
          <label className="flex items-center justify-center gap-2 mb-6 text-sm">
            <input
              type="checkbox"
              checked={availableNow}
              onChange={e => setAvailableNow(e.target.checked)}
            />
            I’m available now
          </label>
        )}

        <button
          onClick={continueOnboarding}
          disabled={!role || loading}
          className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl disabled:opacity-50"
        >
          {loading ? 'Saving…' : 'Continue'}
        </button>
      </div>
    </div>
  )
}