'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// Admins only: switch the whole app between the family view and the Pro view.
export default function ViewAsToggle() {
  const [viewAs, setViewAs] = useState<'client' | 'pro'>('client')
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    setViewAs(/(?:^|; )viewAs=pro/.test(document.cookie) ? 'pro' : 'client')
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }: any) => {
      if (!user) return
      const { data } = await supabase.from('profiles').select('role').eq('id', user.id).single()
      if (data?.role === 'admin') setIsAdmin(true)
    })
  }, [])

  function choose(v: 'client' | 'pro') {
    setViewAs(v)
    document.cookie = `viewAs=${v}; path=/; max-age=86400; SameSite=Lax`
    window.dispatchEvent(new Event('viewAsChange'))
  }

  if (!isAdmin) return null
  const btn = (v: 'client' | 'pro', label: string) => (
    <button type="button" onClick={() => choose(v)} aria-pressed={viewAs === v}
      className={`px-3 py-1 rounded-full text-sm font-medium ${viewAs === v ? 'bg-matcha text-matcha-foreground' : 'text-ink'}`}>{label}</button>
  )
  return (
    <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 rounded-full p-1 text-sm">
      <span className="pl-2 pr-1 text-amber-800 font-medium">View as</span>{btn('client', 'Family')}{btn('pro', 'Pro')}
    </div>
  )
}
