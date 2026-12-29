'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { AppearanceCard, NotificationPrefsCard, PauseCard, ReferralCard } from '@/components/settings-cards'
import BillingCard from '@/components/billing-card'
import { useToast } from '@/components/toast'

export default function SettingsPage() {
  const { toast, confirm } = useToast()
  const supabase = createClient()
  const router = useRouter()
  const [profile, setProfile] = useState<any>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    ;(async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.push('/login'); return }
      setProfile((await supabase.from('profiles').select('*').eq('id', user.id).single()).data)
    })()
  }, [router])

  async function deactivate() {
    if (!(await confirm('Deactivate your account? Your profile will be hidden. You can contact support to reactivate later.', { yes: 'Deactivate', danger: true }))) return
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (user) { await supabase.from('profiles').update({ deactivated: true }).eq('id', user.id); await supabase.auth.signOut(); router.push('/') }
    setLoading(false)
  }
  async function deleteAccount() {
    if (!(await confirm('This will permanently delete your account and data. This cannot be undone.', { yes: 'Continue', danger: true }))) return
    if (prompt('Type DELETE to confirm permanent deletion') !== 'DELETE') return
    setLoading(true)
    const { error } = await supabase.functions.invoke('delete-account')
    if (error) toast('Error: ' + error.message, 'error'); else { await supabase.auth.signOut(); router.push('/') }
    setLoading(false)
  }

  if (!profile) return <div className="skeleton h-64 max-w-2xl mx-auto" />
  const isPro = profile.role === 'pro'
  const items = isPro
    ? [[!!profile.avatar_url, 'Photo'], [!!profile.hourly_rate, 'Hourly rate'], [!!profile.bio, 'Bio'], [!!profile.years_experience, 'Years of experience'], [!!(profile.preferences && profile.preferences.length), 'Preferences / can help with'], [!!profile.city, 'City / location']]
    : [[!!profile.avatar_url, 'Photo'], [!!profile.full_name, 'Full name'], [!!profile.city, 'City / location'], [!!profile.bio, 'About your family']]
  const percent = Math.round((items.filter(i => i[0]).length / items.length) * 100)
  const card = 'bg-surface border border-line rounded-2xl p-6'

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div><h1 className="text-3xl sm:text-4xl font-semibold">Settings</h1><p className="text-muted mt-1">Manage your account, plan, and privacy.</p></div>

      <div className={card}>
        <div className="flex items-center justify-between mb-2"><h2 className="text-lg font-semibold">{isPro ? 'Pro checklist' : 'Profile checklist'}</h2><span className="text-sm font-semibold text-matcha">{percent}%</span></div>
        <div className="w-full bg-surface-subtle rounded-full h-2 mb-4"><div className="bg-matcha h-2 rounded-full transition-all" style={{ width: `${percent}%` }} /></div>
        <ul className="space-y-2 text-sm">{items.map(i => <li key={String(i[1])} className="flex items-center gap-2"><span className={i[0] ? 'text-matcha' : 'text-muted'}>{i[0] ? '✓' : '○'}</span>{i[1]}</li>)}</ul>
        <div className="mt-5 flex flex-wrap gap-4 text-sm font-semibold text-matcha">
          <Link href="/dashboard/profile">Edit profile →</Link>
          {isPro && <Link href="/dashboard/availability">Update availability →</Link>}
          <Link href="/dashboard/jobs/new">{isPro ? 'Post an offer →' : 'Post a request →'}</Link>
        </div>
      </div>

      <AppearanceCard />
      <BillingCard />
      <ReferralCard />
      <NotificationPrefsCard />
      <PauseCard />

      <div className={card}>
        <h2 className="font-semibold mb-1">Deactivate account</h2>
        <p className="text-sm text-muted mb-4">Your profile will be hidden and you will be signed out. Want a temporary break instead? Use Pause above.</p>
        <button onClick={deactivate} disabled={loading} className="bg-surface-subtle hover:bg-line px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-50">Deactivate account</button>
      </div>
      <div className="border border-red-300 rounded-2xl p-6">
        <h2 className="font-semibold text-red-700 mb-1">Delete account</h2>
        <p className="text-sm text-muted mb-4">Permanently delete your account and data. This cannot be undone.</p>
        <button onClick={deleteAccount} disabled={loading} className="bg-red-600 hover:bg-red-700 text-white px-5 py-2 rounded-xl text-sm font-semibold disabled:opacity-50">Delete account permanently</button>
      </div>
    </div>
  )
}
