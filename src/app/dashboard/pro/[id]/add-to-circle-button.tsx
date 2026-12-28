'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AddToCircleButton({ proId, isPlus = true }: { proId: string; isPlus?: boolean }) {
  const supabase = createClient()
  const [added, setAdded] = useState(false)
  const [loading, setLoading] = useState(true)
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    async function check() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (!user) {
        setLoading(false)
        return
      }

      const { data } = await supabase
        .from('circle_members')
        .select('id')
        .eq('client_id', user.id)
        .eq('pro_id', proId)
        .maybeSingle()

      setAdded(!!data)
      setLoading(false)
    }
    check()
  }, [proId])

  async function toggle() {
    if (!user) {
      window.location.href = '/login'
      return
    }
    if (!isPlus && !added) { window.location.href = '/dashboard/plus'; return }
    setLoading(true)

    if (added) {
      await supabase
        .from('circle_members')
        .delete()
        .eq('client_id', user.id)
        .eq('pro_id', proId)
      setAdded(false)
    } else {
      await supabase
        .from('circle_members')
        .insert({ client_id: user.id, pro_id: proId })
      setAdded(true)
    }
    setLoading(false)
  }

  if (loading) return <button className="opacity-50 px-4 py-2 rounded-xl border" disabled>…</button>

  return (
    <button
      onClick={toggle}
      className={`px-4 py-2 rounded-xl text-sm font-medium border ${
        added
          ? 'bg-sage-soft border-matcha text-matcha'
          : 'border-matcha text-matcha'
      }`}
    >
      {added ? 'In Circle' : 'Add to Circle'}
    </button>
  )
}