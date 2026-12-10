'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function ProOnboarding() {
  const [services, setServices] = useState<string[]>([])
  const [hourlyRate, setHourlyRate] = useState('')
  const [city, setCity] = useState('')
  const [availableNow, setAvailableNow] = useState(false)
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const serviceOptions = ['Childcare', 'Parent Support', 'Household', 'Errands', 'Meals']

  function toggle(item: string) {
    setServices(prev =>
      prev.includes(item) ? prev.filter(s => s !== item) : [...prev, item]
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
        role: 'pro',
        hourly_rate: hourlyRate ? Number(hourlyRate) : null,
        city,
        available_now: availableNow,
        services: services.join(', '),
        onboarding_complete: true
      })
      .eq('id', user.id)

    setLoading(false)
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-[#fbf8f3] flex items-center justify-center px-4">
      <div className="w-full max-w-lg bg-white border rounded-2xl p-8">
        <h1 className="text-2xl font-semibold mb-6">Set up your Pro profile</h1>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <p className="text-sm font-medium mb-2">Services you offer</p>
            <div className="flex flex-wrap gap-2">
              {serviceOptions.map(opt => (
                <button
                  type="button"
                  key={opt}
                  onClick={() => toggle(opt)}
                  className={`px-4 py-2 rounded-full border text-sm ${
                    services.includes(opt)
                      ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                      : 'border-[#f0ebe3]'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          <input
            type="number"
            value={hourlyRate}
            onChange={e => setHourlyRate(e.target.value)}
            placeholder="Hourly rate"
            className="w-full border rounded-xl p-3"
          />

          <input
            value={city}
            onChange={e => setCity(e.target.value)}
            placeholder="City"
            className="w-full border rounded-xl p-3"
          />

          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={availableNow}
              onChange={e => setAvailableNow(e.target.checked)}
            />
            Available now
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl disabled:opacity-50"
          >
            {loading ? 'Saving…' : 'Finish setup'}
          </button>
        </form>
      </div>
    </div>
  )
}