'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function ProfilePage() {
  const [user, setUser] = useState<any>(null)
  const [fullName, setFullName] = useState('')
  const [bio, setBio] = useState('')
  const [city, setCity] = useState('')
  const [hourlyRate, setHourlyRate] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUser(user)

      const { data } = await supabase
        .from('profiles')
        .select('full_name, bio, city, hourly_rate')
        .eq('id', user.id)
        .single()

      if (data) {
        setFullName(data.full_name || '')
        setBio(data.bio || '')
        setCity(data.city || '')
        setHourlyRate(data.hourly_rate?.toString() || '')
      }
      setLoading(false)
    }
    load()
  }, [router])

  async function save() {
    if (!user) return
    setSaving(true)
    const supabase = createClient()
    await supabase
      .from('profiles')
      .update({
        full_name: fullName,
        bio,
        city,
        hourly_rate: hourlyRate ? Number(hourlyRate) : null
      })
      .eq('id', user.id)
    setSaving(false)
    alert('Profile saved')
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Your profile</h1>
      <div className="bg-white border rounded-2xl p-6 space-y-4">
        <input
          value={fullName}
          onChange={e => setFullName(e.target.value)}
          placeholder="Full name"
          className="w-full border rounded-xl p-3"
        />
        <input
          value={city}
          onChange={e => setCity(e.target.value)}
          placeholder="City"
          className="w-full border rounded-xl p-3"
        />
        <input
          type="number"
          value={hourlyRate}
          onChange={e => setHourlyRate(e.target.value)}
          placeholder="Hourly rate"
          className="w-full border rounded-xl p-3"
        />
        <textarea
          value={bio}
          onChange={e => setBio(e.target.value)}
          placeholder="Bio"
          className="w-full border rounded-xl p-3"
          rows={4}
        />
        <button
          onClick={save}
          disabled={saving}
          className="bg-[#5c7d4e] text-white px-6 py-3 rounded-xl disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save profile'}
        </button>
      </div>
    </div>
  )
}