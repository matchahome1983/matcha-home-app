'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function SettingsPage() {
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function deactivate() {
    if (!confirm('Deactivate your account?')) return
    setLoading(true)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    await supabase
      .from('profiles')
      .update({ deactivated: true })
      .eq('id', user.id)

    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Settings</h1>
      <div className="bg-white border rounded-2xl p-6">
        <h2 className="font-medium mb-2">Account</h2>
        <p className="text-sm text-gray-600 mb-4">
          Deactivate your account if you no longer want to use Matcha Home.
        </p>
        <button
          onClick={deactivate}
          disabled={loading}
          className="border border-red-300 text-red-600 px-4 py-2 rounded-xl text-sm disabled:opacity-50"
        >
          {loading ? 'Deactivating…' : 'Deactivate account'}
        </button>
      </div>
    </div>
  )
}