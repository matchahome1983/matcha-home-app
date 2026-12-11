'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function LogoutButton() {
  const supabase = createClient()
  const router = useRouter()
  const [signingOut, setSigningOut] = useState(false)

  async function handleLogout() {
    setSigningOut(true)
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={signingOut}
      className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium text-muted hover:text-ink hover:bg-surface-subtle transition disabled:opacity-60"
    >
      <LogOut className="h-4 w-4" />
      <span>{signingOut ? 'Signing out…' : 'Log out'}</span>
    </button>
  )
}