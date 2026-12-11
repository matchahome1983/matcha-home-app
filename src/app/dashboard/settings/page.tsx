// src/app/dashboard/settings/page.tsx
'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import {
  AppearanceCard,
  PauseCard,
  PlanCard,
  ReferralCard,
} from '@/components/settings-cards'

export default function SettingsPage() {
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  async function deactivate() {
    if (
      !confirm(
        'Deactivate your account? Your profile will be hidden. You can contact support to reactivate later.'
      )
    )
      return
    setLoading(true)
    const {
      data: { user },
    } = await supabase.auth.getUser()
    if (user) {
      await supabase
        .from('profiles')
        .update({ deactivated: true })
        .eq('id', user.id)
      await supabase.auth.signOut()
      router.push('/')
    }
    setLoading(false)
  }

  async function deleteAccount() {
    if (
      !confirm(
        'This will permanently delete your account and data. This cannot be undone.'
      )
    )
      return
    const confirmText = prompt('Type DELETE to confirm permanent deletion')
    if (confirmText !== 'DELETE') return
    setLoading(true)
    const { error } = await supabase.functions.invoke('delete-account')
    if (error) {
      alert('Error: ' + error.message)
    } else {
      await supabase.auth.signOut()
      router.push('/')
    }
    setLoading(false)
  }

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight">
          Settings
        </h1>
        <p className="text-sm text-muted mt-1">
          Manage your account preferences, plan, and privacy controls.
        </p>
      </div>

      <div className="space-y-5">
        <AppearanceCard />
        <PlanCard />
        <ReferralCard />
        <PauseCard />

        <div className="border border-line bg-surface rounded-3xl p-6">
          <h2 className="font-serif text-lg font-semibold mb-1">
            Deactivate account
          </h2>
          <p className="text-sm text-muted mb-4">
            Your profile will be hidden and you will be signed out. Want a
            temporary break instead? Use Pause above.
          </p>
          <button
            type="button"
            onClick={deactivate}
            disabled={loading}
            className="h-10 px-5 rounded-full bg-surface-subtle hover:bg-line/60 text-ink text-sm font-semibold disabled:opacity-50 transition"
          >
            Deactivate account
          </button>
        </div>

        <div className="border border-red-200 rounded-3xl p-6 bg-red-50/50 dark:bg-red-950/25 dark:border-red-900/60">
          <h2 className="font-serif text-lg font-semibold text-red-700 dark:text-red-300 mb-1">
            Delete account
          </h2>
          <p className="text-sm text-muted mb-4">
            Permanently delete your account and associated data. This action
            cannot be undone.
          </p>
          <button
            type="button"
            onClick={deleteAccount}
            disabled={loading}
            className="h-10 px-5 rounded-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold disabled:opacity-50 transition"
          >
            Delete account permanently
          </button>
        </div>
      </div>
    </div>
  )
}