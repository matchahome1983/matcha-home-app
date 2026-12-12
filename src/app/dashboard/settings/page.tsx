'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function SettingsPage() {
  const [profile, setProfile] = useState<any>(null)
  const [theme, setTheme] = useState<'light' | 'dark' | 'system'>('light')
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(data)
      setLoading(false)
    }
    load()

    const saved = localStorage.getItem('theme') as 'light' | 'dark' | 'system' | null
    const initial = saved || 'light'
    setTheme(initial)
    applyTheme(initial)
  }, [router])

  function applyTheme(value: 'light' | 'dark' | 'system') {
    const root = document.documentElement
    if (value === 'dark') {
      root.classList.add('dark')
    } else if (value === 'light') {
      root.classList.remove('dark')
    } else {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      root.classList.toggle('dark', prefersDark)
    }
    localStorage.setItem('theme', value)
  }

  function changeTheme(value: 'light' | 'dark' | 'system') {
    setTheme(value)
    applyTheme(value)
  }

  if (loading) return <div className="p-8 text-center text-gray-500">Loading…</div>
  if (!profile) return null

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-3xl font-semibold mb-2">Settings</h1>
      <p className="text-gray-600 dark:text-gray-400 mb-8">
        Manage your account preferences, plan, and privacy controls.
      </p>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <h2 className="text-xl font-semibold mb-1">Appearance</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Choose how Matcha Home looks.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => changeTheme('light')}
            className={`px-5 py-2 rounded-full text-sm font-medium ${
              theme === 'light'
                ? 'bg-[#5c7d4e] text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            Light
          </button>
          <button
            onClick={() => changeTheme('dark')}
            className={`px-5 py-2 rounded-full text-sm font-medium ${
              theme === 'dark'
                ? 'bg-[#5c7d4e] text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            Dark
          </button>
          <button
            onClick={() => changeTheme('system')}
            className={`px-5 py-2 rounded-full text-sm font-medium ${
              theme === 'system'
                ? 'bg-[#5c7d4e] text-white'
                : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
            }`}
          >
            Match my device
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6 mb-6">
        <h2 className="text-xl font-semibold mb-1">Your plan: Plus</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
          Your free Plus is active through 2/10/2027.
        </p>
        <ul className="space-y-2 text-sm">
          <li className="flex items-center gap-2">✓ Everything in Lite</li>
          <li className="flex items-center gap-2">✓ See Available Now Pros</li>
          <li className="flex items-center gap-2">✓ Instant Book</li>
          <li className="flex items-center gap-2">✓ Priority support</li>
        </ul>
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-6">
        <h2 className="text-xl font-semibold mb-1">Share Matcha Home, get a free month</h2>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Earn 30 days of Plus when someone you refer books their first Pro or completes their first job.
        </p>
      </div>
    </div>
  )
}