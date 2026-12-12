'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const SERVICES = [
  'Childcare',
  'Parent Support',
  'House Refresh',
  'Laundry & Dishes',
  'Simple Meal Prep',
  'Errands',
  'Party Help',
  'Tutoring'
]
const CERTS = ['CPR / First Aid', 'Food Safety', 'Early Childhood Education', 'None yet']

export default function ProOnboarding() {
  const [step, setStep] = useState(1)
  const [services, setServices] = useState<string[]>([])
  const [certs, setCerts] = useState<string[]>([])
  const [bio, setBio] = useState('')
  const [availableNow, setAvailableNow] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  function toggle(list: string[], setList: any, item: string) {
    setList(list.includes(item) ? list.filter(i => i !== item) : [...list, item])
  }

  async function finish() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const serviceRows = services.map(name => ({ pro_id: user.id, service_name: name }))
    if (serviceRows.length) await supabase.from('pro_services').insert(serviceRows)

    const certRows = certs.filter(c => c !== 'None yet').map(name => ({ pro_id: user.id, cert_name: name }))
    if (certRows.length) await supabase.from('pro_certifications').insert(certRows)

    await supabase.from('profiles').update({ 
      bio: bio || null,
      available_now: availableNow 
    }).eq('id', user.id)

    router.push('/dashboard')
    setLoading(false)
  }

  return (
    <div>
      <div className="flex gap-1 mb-8">
        {[1,2,3,4].map(i => (
          <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-matcha' : 'bg-[#e8e0d5]'}`} />
        ))}
      </div>

      {step === 1 && (
        <>
          <h1 className="text-2xl font-semibold text-ink mb-2">What can you help with?</h1>
          <p className="text-muted mb-6">Select all that apply. You can change this later.</p>
          <div className="flex flex-wrap gap-2 mb-8">
            {SERVICES.map(s => (
              <button
                key={s}
                onClick={() => toggle(services, setServices, s)}
                className={`px-4 py-2.5 rounded-full text-sm border min-h-[44px] ${
                  services.includes(s) ? 'bg-matcha text-white border-matcha' : 'border-line text-ink'
                }`}
              >
                {s}
              </button>
            ))}
          </div>
          <button onClick={() => setStep(2)} className="w-full bg-matcha text-matcha-foreground py-3 rounded-xl font-medium">
            Continue
          </button>
        </>
      )}

      {step === 2 && (
        <>
          <h1 className="text-2xl font-semibold text-ink mb-2">Any certifications?</h1>
          <p className="text-muted mb-6">Optional — adds trust badges to your profile.</p>
          <div className="flex flex-wrap gap-2 mb-8">
            {CERTS.map(c => (
              <button
                key={c}
                onClick={() => toggle(certs, setCerts, c)}
                className={`px-4 py-2.5 rounded-full text-sm border min-h-[44px] ${
                  certs.includes(c) ? 'bg-matcha text-white border-matcha' : 'border-line text-ink'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="flex gap-3">
            <button onClick={() => setStep(1)} className="flex-1 border border-line py-3 rounded-xl">Back</button>
            <button onClick={() => setStep(3)} className="flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl font-medium">Continue</button>
          </div>
        </>
      )}

      {step === 3 && (
        <>
          <h1 className="text-2xl font-semibold text-ink mb-2">A little about you</h1>
          <p className="text-muted mb-4">
            Share a bit about the help you’ve given before. The more you describe what you’re good at, the easier it is for families to find you when they’re looking for exactly that.
          </p>
          <textarea
            rows={5}
            value={bio}
            onChange={e => setBio(e.target.value)}
            placeholder="I’ve been helping families for a few years, mostly with after-school childcare and keeping things running smoothly at home. I’m also comfortable spending time with older parents who just want company and a hand with everyday things. Reliable, easygoing, and happy to help with whatever’s needed."
            className="w-full border border-line rounded-xl px-4 py-3 text-sm mb-6 focus:outline-none focus:ring-2 focus:ring-matcha"
          />
          <div className="flex gap-3">
            <button onClick={() => setStep(2)} className="flex-1 border border-line py-3 rounded-xl">Back</button>
            <button onClick={() => setStep(4)} className="flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl font-medium">Continue</button>
          </div>
        </>
      )}

      {step === 4 && (
        <>
          <h1 className="text-2xl font-semibold text-ink mb-2">Available now?</h1>
          <p className="text-muted mb-6">Clients can Instant Book you when this is on.</p>
          <label className="flex items-center gap-3 p-4 bg-surface rounded-2xl border border-line mb-8">
            <input
              type="checkbox"
              checked={availableNow}
              onChange={e => setAvailableNow(e.target.checked)}
              className="w-5 h-5"
            />
            <span className="font-medium">I’m available right now</span>
          </label>
          <div className="flex gap-3">
            <button onClick={() => setStep(3)} className="flex-1 border border-line py-3 rounded-xl">Back</button>
            <button onClick={finish} disabled={loading} className="flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl font-medium disabled:opacity-50">
              {loading ? 'Saving...' : 'Finish'}
            </button>
          </div>
        </>
      )}
    </div>
  )
}