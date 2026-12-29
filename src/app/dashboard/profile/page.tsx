'use client'

import { suggestion } from '@/lib/pricing'
import { SERVICES, rateFields } from '@/lib/services'
import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { CheckCircle2, MapPin, ShieldCheck } from 'lucide-react'
import PhotoUpload from './photo-upload'
import { useToast } from '@/components/toast'

const CERTS = [
  'CPR / First Aid',
  'Food Safety',
  'Early Childhood Education',
]

export default function ProfilePage() {
  const { toast } = useToast()
  const [profile, setProfile] = useState<any>(null)
  const [rates, setRates] = useState<Record<string, Record<string, number>>>({})
  const [services, setServices] = useState<string[]>([])
  const [certs, setCerts] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [savedBanner, setSavedBanner] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    load()
  }, [])

  async function load() {
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return router.push('/login')

    const { data: prof } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .single()
    setProfile(prof)

    const { data: svc } = await supabase
      .from('pro_services')
      .select('service_name, rates')
      .eq('pro_id', user.id)
    setServices(svc?.map((s: any) => s.service_name) || [])
    setRates(Object.fromEntries((svc || []).map((s: any) => [s.service_name, s.rates || {}])))

    const { data: c } = await supabase
      .from('pro_certifications')
      .select('cert_name')
      .eq('pro_id', user.id)
    setCerts(c?.map((x: any) => x.cert_name) || [])

    setLoading(false)
  }

  function toggle(list: string[], setList: any, item: string) {
    setList(
      list.includes(item) ? list.filter((i) => i !== item) : [...list, item]
    )
  }

  async function save() {
    setSaving(true)
    setSavedBanner(false)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (!user) return

    await supabase
      .from('profiles')
      .update({
        full_name: profile.full_name,
        bio: profile.bio,
        hourly_rate: profile.hourly_rate,
        city: profile.city,
        address: profile.address,
        available_now: profile.available_now,
      })
      .eq('id', user.id)

    await supabase.from('pro_services').delete().eq('pro_id', user.id)
    {
      const held: string[] = []
      for (const name of services) {
        const { error } = await supabase.from('pro_services').insert({ pro_id: user.id, service_name: name, rates: rates[name] || {} })
        if (error) { if (/livescan/i.test(error.message)) held.push(name); else toast(name + ' did not save: ' + error.message, 'error') }
      }
      if (held.length) toast(held.join(' and ') + ' can be added once your LiveScan is approved. Your other services are saved.')
    }

    await supabase.from('pro_certifications').delete().eq('pro_id', user.id)
    if (certs.length) {
      await supabase
        .from('pro_certifications')
        .insert(certs.map((name) => ({ pro_id: user.id, cert_name: name })))
    }

    setSaving(false)
    setSavedBanner(true)
    router.refresh()
  }

  if (loading)
    return (
      <div className="max-w-2xl mx-auto h-80 rounded-3xl bg-surface border border-line animate-pulse" />
    )
  if (!profile) return null

  const isPro = profile.role === 'pro'
  const fieldClass =
    'w-full h-11 border border-line bg-surface-subtle/60 focus:bg-surface rounded-2xl px-3.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-matcha/30 transition'

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
          Profile
        </h1>
        <p className="text-sm text-muted mt-1">
          Keep your local details, services, and availability up to date.
        </p>
      </div>

      <div className="bg-surface rounded-3xl p-6 border border-line shadow-xs space-y-6">
        <PhotoUpload currentUrl={profile.avatar_url} userId={profile.id} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              Full name
            </label>
            <input
              value={profile.full_name || ''}
              onChange={(e) =>
                setProfile({ ...profile, full_name: e.target.value })
              }
              className={fieldClass}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
              City
            </label>
            <div className="relative">
              <input
                value={profile.city || ''}
                onChange={(e) =>
                  setProfile({ ...profile, city: e.target.value })
                }
                placeholder="Granite Bay"
                className={fieldClass}
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
            Street address
          </label>
          <input
            value={profile.address || ''}
            onChange={(e) =>
              setProfile({ ...profile, address: e.target.value })
            }
            placeholder="123 Main St"
            className={fieldClass}
          />
          <p className="text-xs text-muted mt-1.5 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5 text-matcha" />
            Used only for Instant Book arrival estimates
          </p>
        </div>

        {isPro && (
          <>
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Hourly rate ($ USD)
              </label>
              <input
                type="number"
                value={profile.hourly_rate || ''}
                onChange={(e) =>
                  setProfile({ ...profile, hourly_rate: e.target.value })
                }
                className={`${fieldClass} tabular-nums`}
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-muted mb-1.5">
                Bio
              </label>
              <textarea
                value={profile.bio || ''}
                onChange={(e) =>
                  setProfile({ ...profile, bio: e.target.value })
                }
                rows={3}
                className="w-full border border-line bg-surface-subtle/60 focus:bg-surface rounded-2xl p-3.5 text-sm text-ink focus:outline-none focus:ring-2 focus:ring-matcha/30 transition"
              />
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5">
                Services
              </p>
              <div className="flex flex-wrap gap-2">
                {SERVICES.map((s) => {
                  const active = services.includes(s)
                  return (
                    <button
                      key={s}
                      type="button"
                      onClick={() => toggle(services, setServices, s)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        active
                          ? 'bg-matcha text-matcha-foreground border-matcha'
                          : 'bg-surface border-line text-ink hover:bg-surface-subtle'
                      }`}
                    >
                      {s}
                    </button>
                  )
                })}
              </div>
              {services.map((name) => (
                <fieldset key={name} className="mt-4">
                  <legend className="text-sm font-semibold">{name}</legend>
                  <div className="flex flex-wrap gap-3 mt-1">
                    {rateFields(name).map((field) => (
                      <label key={field} className="text-xs text-muted">{field} ($)
                        <input type="number" min="0" step="0.01" value={rates[name]?.[field] ?? ''}
                          onChange={(e) => setRates({ ...rates, [name]: { ...rates[name], [field]: Number(e.target.value) } })}
                          className="block w-28 mt-1 rounded-xl border border-line bg-surface p-2 text-sm text-ink" />
                        <span className="block mt-1">Typical {suggestion(name, field)}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>

            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2.5 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-matcha" />
                Certifications
              </p>
              <div className="flex flex-wrap gap-2">
                {CERTS.map((c) => {
                  const active = certs.includes(c)
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => toggle(certs, setCerts, c)}
                      className={`px-3.5 py-2 rounded-full text-xs font-semibold border transition ${
                        active
                          ? 'bg-matcha text-matcha-foreground border-matcha'
                          : 'bg-surface border-line text-ink hover:bg-surface-subtle'
                      }`}
                    >
                      {c}
                    </button>
                  )
                })}
              </div>
            </div>

            <label className="flex items-center gap-3 p-3.5 rounded-2xl bg-surface-subtle/70 border border-line text-sm font-medium cursor-pointer">
              <input
                type="checkbox"
                checked={profile.available_now || false}
                onChange={(e) =>
                  setProfile({ ...profile, available_now: e.target.checked })
                }
                className="h-4 w-4 rounded accent-matcha"
              />
              <span>Available Now</span>
            </label>
          </>
        )}

        {savedBanner && (
          <p className="text-sm font-semibold text-matcha bg-sage-soft px-4 py-2.5 rounded-2xl inline-flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            Profile saved
          </p>
        )}

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="w-full h-12 rounded-full bg-matcha hover:opacity-95 text-matcha-foreground text-sm font-semibold disabled:opacity-50 transition"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
    </div>
  )
}