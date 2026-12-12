'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ViewAsToggle() {
  const [viewAs, setViewAs] = useState<'client' | 'pro'>('client')
  const [isAdmin, setIsAdmin] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return
      const { data } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()
      if (data?.role === 'admin') setIsAdmin(true)
    })
  }, [])

  useEffect(() => {
    if (isAdmin) {
      document.cookie = `viewAs=${viewAs}; path=/; max-age=86400`
      window.dispatchEvent(new Event('viewAsChange'))
    }
  }, [viewAs, isAdmin])

  if (!isAdmin) return null

  return (
    <div className="flex items-center gap-2 text-sm bg-amber-50 border border-amber-200 rounded-full px-3 py-1">
      <span className="text-amber-800 font-medium">View as:</span>
      <button
        onClick={() => setViewAs('client')}
        className={`px-3 py-1 rounded-full ${viewAs === 'client' ? 'bg-[#5c7d4e] text-white' : 'bg-white text-gray-700'}`}
      >
        Client
      </button>
      <button
        onClick={() => setViewAs('pro')}
        className={`px-3 py-1 rounded-full ${viewAs === 'pro' ? 'bg-[#5c7d4e] text-white' : 'bg-white text-gray-700'}`}
      >
        Pro
      </button>
    </div>
  )
}