'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function ReferralsPage() {
  const [code, setCode] = useState('')
  const [message, setMessage] = useState('')
  const [referrals, setReferrals] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setLoading(false)
        return
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('referral_code')
        .eq('id', user.id)
        .single()

      setCode(profile?.referral_code || '')

      const { data } = await supabase
        .from('profiles')
        .select('full_name, created_at')
        .eq('referred_by', user.id)

      setReferrals(data || [])
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Referrals</h1>
      <div className="bg-white border rounded-2xl p-6 mb-6">
        <p className="text-sm text-gray-600 mb-2">Your referral code</p>
        <p className="text-2xl font-mono font-semibold">{code || '—'}</p>
        <button
          onClick={() => {
            navigator.clipboard.writeText(code)
            setMessage('Copied!')
            setTimeout(() => setMessage(''), 2000)
          }}
          className="mt-3 text-sm text-[#5c7d4e] font-medium"
        >
          Copy code
        </button>
        {message && <p className="text-sm text-green-700 mt-2">{message}</p>}
      </div>

      <h2 className="font-medium mb-3">People you’ve referred</h2>
      {referrals.length === 0 ? (
        <p className="text-gray-500 text-sm">No referrals yet.</p>
      ) : (
        referrals.map((r, i) => (
          <div key={i} className="border-b py-3 text-sm">
            {r.full_name} · joined {new Date(r.created_at).toLocaleDateString()}
          </div>
        ))
      )}
    </div>
  )
}