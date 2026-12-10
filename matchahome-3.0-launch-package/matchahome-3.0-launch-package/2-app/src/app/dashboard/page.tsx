'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { isHidden } from '@/lib/plans'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

const greet = () => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening' }

export default function DashboardPage() {
  const supabase = createClient()
  const [profile, setProfile] = useState<any>(null)
  const [pros, setPros] = useState<any[]>([])
  const [next, setNext] = useState<any>(null)
  const [pending, setPending] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: me } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      setProfile(me)
      const isPro = me?.role === 'pro'

      const bk = await supabase.from('bookings').select('id, start_time, status, client_id, pro_id')
        .eq(isPro ? 'pro_id' : 'client_id', user.id).in('status', ['pending', 'confirmed'])
        .gte('start_time', new Date(Date.now() - 3600000).toISOString()).order('start_time').limit(1)
      const b = bk.data?.[0]
      if (b) {
        const { data: other } = await supabase.from('profiles').select('full_name').eq('id', isPro ? b.client_id : b.pro_id).single()
        setNext({ ...b, with: other?.full_name })
      }

      if (isPro) {
        const { count } = await supabase.from('bookings').select('id', { count: 'exact', head: true }).eq('pro_id', user.id).eq('status', 'pending')
        setPending(count || 0)
      } else {
        const { data } = await supabase.from('profiles').select('id, full_name, city, hourly_rate, avatar_url, available_now, deactivated, paused_at, resume_on')
          .eq('role', 'pro').eq('available_now', true).limit(8)
        setPros((data || []).filter((p: any) => !isHidden(p)))
      }
      setLoading(false)
    }
    load()
  }, [])

  const isPro = profile?.role === 'pro'
  const first = profile?.full_name?.split(' ')[0]
  const when = next ? `${dayLabel(ymdInTz(Date.parse(next.start_time)), ymdInTz(Date.now()))} · ${formatTimeMs(Date.parse(next.start_time))}` : ''
  const tiles: [string, string, string, string][] = isPro
    ? [['/dashboard/requests', 'Requests', 'Accept or decline', '✉'], ['/dashboard/availability', 'Schedule', 'Set your hours', '🗓'], ['/dashboard/bookings', 'Bookings', 'Upcoming and past', '✓'], ['/dashboard/messages', 'Messages', 'Talk to families', '💬']]
    : [['/dashboard/search', 'Find Pros', 'Filter by day, price, service', '🔎'], ['/dashboard/circle', 'Your Circle', 'Rebook favorites', '♥'], ['/dashboard/bookings', 'My Bookings', 'Upcoming and past', '✓'], ['/dashboard/messages', 'Messages', 'Talk to Pros', '💬']]

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <section className="rounded-3xl bg-gradient-to-br from-[#5c7d4e] to-[#3f6b45] text-white p-6 sm:p-8">
        {profile ? (
          <>
            <h1 className="text-3xl sm:text-4xl font-semibold">{greet()}{first ? `, ${first}` : ''}</h1>
            <p className="mt-2 text-white/85">{isPro ? (pending ? `You have ${pending} booking request${pending > 1 ? 's' : ''} waiting.` : 'No new requests right now.') : 'What can we help with today?'}</p>
            <div className="flex flex-wrap gap-3 mt-5">
              {isPro ? (
                <>
                  <Link href="/dashboard/requests" className="bg-white text-[#3f6b45] px-5 py-2.5 rounded-full text-sm font-semibold">{pending ? 'Review requests' : 'View requests'}</Link>
                  <Link href="/dashboard/availability" className="border border-white/60 px-5 py-2.5 rounded-full text-sm font-semibold">Update schedule</Link>
                </>
              ) : (
                <>
                  <Link href="/dashboard/search" className="bg-white text-[#3f6b45] px-5 py-2.5 rounded-full text-sm font-semibold">Find a Pro</Link>
                  <Link href="/dashboard/search?now=1" className="border border-white/60 px-5 py-2.5 rounded-full text-sm font-semibold">Who’s available now</Link>
                </>
              )}
            </div>
          </>
        ) : <div className="h-24" />}
      </section>

      {next && (
        <Link href="/dashboard/bookings" className="block bg-white border border-[#f0ebe3] rounded-2xl p-5 hover:border-[#5c7d4e]">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#5c7d4e]">Next booking</p>
          <p className="font-semibold mt-1">{when}{next.with ? ` with ${next.with}` : ''}</p>
          <p className="text-sm text-gray-500 mt-0.5 capitalize">{next.status}</p>
        </Link>
      )}

      {!isPro && (
        <section>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-xl font-semibold">Available now</h2>
            <Link href="/dashboard/search?now=1" className="text-sm text-[#5c7d4e] font-medium">View all</Link>
          </div>
          {loading ? (
            <div className="flex gap-3"><div className="skeleton h-32 w-56" /><div className="skeleton h-32 w-56" /></div>
          ) : pros.length === 0 ? (
            <div className="bg-white border border-[#f0ebe3] rounded-2xl p-6 text-center">
              <p className="text-gray-600">No Pros are available right now.</p>
              <Link href="/dashboard/search" className="inline-block mt-2 text-sm text-[#5c7d4e] font-medium">Browse all Pros and times</Link>
            </div>
          ) : (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
              {pros.map(p => (
                <Link key={p.id} href={`/dashboard/pro/${p.id}`} className="flex-shrink-0 w-56 bg-white border border-[#f0ebe3] rounded-2xl p-4 hover:border-[#5c7d4e]">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-full bg-[#f0f7ed] overflow-hidden flex items-center justify-center font-medium text-[#5c7d4e]">
                      {p.avatar_url ? <Image src={p.avatar_url} alt="" width={48} height={48} className="object-cover" /> : (p.full_name || 'P')[0]}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium truncate">{p.full_name}</p>
                      <p className="text-xs text-gray-500 truncate">{p.city}{p.hourly_rate ? ` · $${p.hourly_rate}/hr` : ''}</p>
                    </div>
                  </div>
                  <span className="inline-block mt-3 text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">Available now</span>
                  <p className="text-sm text-[#5c7d4e] font-medium mt-2">View and book</p>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        {tiles.map(([href, title, sub, icon]) => (
          <Link key={href} href={href} className="bg-white border border-[#f0ebe3] rounded-2xl p-5 hover:border-[#5c7d4e]">
            <span className="w-10 h-10 rounded-xl bg-[#f0f7ed] text-[#5c7d4e] flex items-center justify-center text-lg mb-3" aria-hidden>{icon}</span>
            <p className="font-semibold">{title}</p>
            <p className="text-sm text-gray-500 mt-0.5">{sub}</p>
          </Link>
        ))}
      </section>
    </div>
  )
}
