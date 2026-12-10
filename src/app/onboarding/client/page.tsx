'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function ClientOnboarding() {
  const [needs, setNeeds] = useState<string[]>([])
  const [city, setCity] = useState('')
  const [oneTimeStart, setOneTimeStart] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const options = ['Childcare', 'Parent Support', 'Household', 'Errands', 'Meals']

  function toggle(need: string) {
    setNeeds(prev =>
      prev.includes(need) ? prev.filter(n => n !== need) : [...prev, need]
    )
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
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
        city,
        needs: needs.join(', '),
        onboarding_complete: true
      })
      .eq('id', user.id)

    setLoading(false)
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-[#fbf8f3] flex items-center justify-center px-4">
      <div className="w-full max-w-lg bg-white border rounded-2xl p-8">
        <h1 className="text-2xl font-semibold mb-6">What do you need help with?</h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex flex-wrap gap-2">
            {options.map(opt => (
              <button
                type="button"
                key={opt}
                onClick={() => toggle(opt)}
                className={`px-4 py-2 rounded-full border text-sm ${
                  needs.includes(opt)
                    ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                    : 'border-[#f0ebe3]'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>

          <input
            value={city}
            onChange={e => setCity(e.target.value)}
            placeholder="Your city"
            className="w-full border rounded-xl p-3"
          />

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Continue'}
          </button>
        </form>
      </div>
    </div>
  )
}