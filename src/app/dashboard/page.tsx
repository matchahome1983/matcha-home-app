'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

export default function DashboardPage() {
  const [profile, setProfile] = useState<any>(null)
  const [pros, setPros] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [service, setService] = useState('')
  const [date, setDate] = useState('')
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(profileData)

      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, city, hourly_rate, avatar_url, available_now')
        .eq('role', 'pro')
        .order('available_now', { ascending: false })
        .limit(8)

      setPros(data || [])
      setLoading(false)
    }
    load()
  }, [router])

  if (loading) return <div className="p-8 text-center">Loading…</div>
  if (!profile) return null

  const isPro = profile.role === 'pro'

  return (
    <div className="max-w-5xl mx-auto">
      <div className="bg-white rounded-2xl shadow-sm border border-[#f0ebe3] p-4 mb-8">
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="border rounded-xl px-4 py-3 text-sm flex-1"
          />
          <select
            value={service}
            onChange={e => setService(e.target.value)}
            className="border rounded-xl px-4 py-3 text-sm flex-1"
          >
            <option value="">Any service</option>
            <option value="Childcare">Childcare</option>
            <option value="Parent Support">Parent Support</option>
            <option value="Household">Household</option>
            <option value="Errands">Errands</option>
          </select>
          <Link
            href={`/dashboard/search?service=${service}&date=${date}`}
            className="bg-[#5c7d4e] text-white px-6 py-3 rounded-xl font-medium text-center hover:bg-[#4a6840]"
          >
            Find Pros
          </Link>
        </div>
      </div>

      {!isPro && (
        <>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold">Available now</h2>
            <Link href="/dashboard/search?now=1" className="text-sm text-[#5c7d4e] hover:underline">
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 mb-10">
            {pros.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/pro/${p.id}`}
                className="bg-white rounded-2xl border border-[#f0ebe3] overflow-hidden hover:shadow-md transition"
              >
                <div className="h-36 bg-[#f0f7ed] relative">
                  {p.avatar_url ? (
                    <Image
                      src={p.avatar_url}
                      alt={p.full_name || ''}
                      fill
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-3xl text-[#5c7d4e] font-medium">
                      {(p.full_name || 'P').charAt(0)}
                    </div>
                  )}
                  {p.available_now && (
                    <span className="absolute top-3 left-3 bg-green-600 text-white text-xs px-2 py-1 rounded-full">
                      Available Now
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-medium truncate">{p.full_name}</h3>
                  <p className="text-sm text-gray-500">{p.city || 'Local'}</p>
                  {p.hourly_rate && (
                    <p className="text-sm text-[#5c7d4e] font-medium mt-1">${p.hourly_rate}/hr</p>
                  )}
                  <div className="flex gap-2 mt-3">
                    <span className="text-xs bg-[#f0f7ed] text-[#5c7d4e] px-2 py-1 rounded-full">
                      Next: Today
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      {isPro && (
        <div className="grid sm:grid-cols-2 gap-4">
          <Link href="/dashboard/requests" className="bg-white border rounded-2xl p-6 hover:border-[#5c7d4e]">
            <h3 className="font-medium">Requests</h3>
            <p className="text-sm text-gray-500 mt-1">Incoming booking requests</p>
          </Link>
          <Link href="/dashboard/availability" className="bg-white border rounded-2xl p-6 hover:border-[#5c7d4e]">
            <h3 className="font-medium">Availability</h3>
            <p className="text-sm text-gray-500 mt-1">Set your hours</p>
          </Link>
        </div>
      )}
    </div>
  )
}