'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

export default function CirclePage() {
  const [members, setMembers] = useState<any[]>([])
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
        .from('circle_members')
        .select(`
          id,
          profiles!pro_id (id, full_name, city, hourly_rate, avatar_url, available_now, years_experience, families_helped)
        `)
        .eq('client_id', user.id)

      setMembers(data || [])
      setLoading(false)
    }
    load()
  }, [router])

  if (loading) return <div className="p-8 text-center text-gray-500">Loading your Circle…</div>

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Your Circle</h1>

      {members.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
          <p className="text-gray-500 mb-4">Your Circle is empty.</p>
          <Link href="/dashboard/search" className="text-[#5c7d4e] font-medium hover:underline">
            Find Pros to add
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {members.map(m => {
            const p = m.profiles
            return (
              <div key={m.id} className="bg-white border border-gray-200 rounded-2xl p-5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-gray-100 overflow-hidden relative">
                    {p.avatar_url ? (
                      <Image src={p.avatar_url} alt="" fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl text-gray-400">
                        {(p.full_name || 'P')[0]}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">{p.full_name}</p>
                    <p className="text-sm text-gray-600">{p.city || 'Local'}</p>
                    {p.hourly_rate && <p className="text-sm">${p.hourly_rate}/hr</p>}
                    {p.years_experience && (
                      <p className="text-xs text-gray-500">{p.years_experience}+ years</p>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex gap-3">
                  <Link
                    href={`/dashboard/pro/${p.id}`}
                    className="flex-1 text-center bg-[#5c7d4e] text-white py-2.5 rounded-xl text-sm font-medium"
                  >
                    Book again
                  </Link>
                  <Link
                    href={`/dashboard/messages?with=${p.id}`}
                    className="flex-1 text-center border border-gray-300 py-2.5 rounded-xl text-sm font-medium"
                  >
                    Message
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}