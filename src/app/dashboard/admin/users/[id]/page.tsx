'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import VerificationEditor from '@/components/verification-editor'
import { useToast } from '@/components/toast'

export default function AdminUserEditPage() {
  const { toast } = useToast()
  const params = useParams()
  const router = useRouter()
  const id = params.id as string
  const [profile, setProfile] = useState<any>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: me } = await supabase.from('profiles').select('role').eq('id', user?.id).single()
      if (me?.role !== 'admin') {
        router.push('/dashboard')
        return
      }

      const { data } = await supabase.from('profiles').select('*').eq('id', id).single()
      setProfile(data)
    }
    load()
  }, [id, router])

  async function save() {
    setSaving(true)
    const supabase = createClient()
    await supabase.from('profiles').update({
      full_name: profile.full_name,
      city: profile.city,
      hourly_rate: profile.hourly_rate ? Number(profile.hourly_rate) : null,
      available_now: profile.available_now,
      bio: profile.bio,
      role: profile.role,
    }).eq('id', id)
    setSaving(false)
    toast('Saved', 'success')
  }

  if (!profile) return <div className="p-8">Loading…</div>

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">Edit User</h1>
      <div className="space-y-4 bg-surface p-6 rounded-2xl border">
        <div>
          <label className="block text-sm mb-1">Full name</label>
          <input
            value={profile.full_name || ''}
            onChange={e => setProfile({ ...profile, full_name: e.target.value })}
            className="w-full border rounded-xl px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">City</label>
          <input
            value={profile.city || ''}
            onChange={e => setProfile({ ...profile, city: e.target.value })}
            className="w-full border rounded-xl px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Hourly rate</label>
          <input
            type="number"
            value={profile.hourly_rate || ''}
            onChange={e => setProfile({ ...profile, hourly_rate: e.target.value })}
            className="w-full border rounded-xl px-3 py-2"
          />
        </div>
        <div>
          <label className="block text-sm mb-1">Bio</label>
          <textarea
            value={profile.bio || ''}
            onChange={e => setProfile({ ...profile, bio: e.target.value })}
            className="w-full border rounded-xl px-3 py-2"
            rows={4}
          />
        </div>
        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={!!profile.available_now}
            onChange={e => setProfile({ ...profile, available_now: e.target.checked })}
          />
          <label>Available now</label>
        </div>
        <div>
          <label className="block text-sm mb-1">Role</label>
          <select
            value={profile.role || 'client'}
            onChange={e => setProfile({ ...profile, role: e.target.value })}
            className="w-full border rounded-xl px-3 py-2"
          >
            <option value="client">client</option>
            <option value="pro">pro</option>
            <option value="admin">admin</option>
          </select>
        </div>
        <button
          onClick={save}
          disabled={saving}
          className="bg-matcha text-matcha-foreground px-6 py-3 rounded-xl font-medium disabled:opacity-50"
        >
          {saving ? 'Saving…' : 'Save changes'}
        </button>
      </div>
      {profile.role === 'pro' && <VerificationEditor proId={id} />}
    </div>
  )
}