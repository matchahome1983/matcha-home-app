'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import LogoutButton from './logout-button'
import { hasPlus } from '@/lib/plans'
import { applyProfileFromMetadata } from '@/lib/profile-setup'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<any>(null)
  const [unread, setUnread] = useState(0)
  const supabase = createClient()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/login'; return }
      let { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
      // First visit after email confirmation: save the details typed at signup, then continue to onboarding.
      if (data && !data.full_name && user.user_metadata?.full_name) {
        if (await applyProfileFromMetadata(supabase, user)) {
          const again = await supabase.from('profiles').select('*').eq('id', user.id).single()
          data = again.data
          router.push(user.user_metadata.role === 'pro' ? '/onboarding' : '/onboarding/client')
        }
      }
      setProfile(data)
    }
    load()
  }, [])

  useEffect(() => {
    if (!profile) return
    supabase.from('notifications').select('id', { count: 'exact', head: true }).eq('user_id', profile.id).is('read_at', null)
      .then(({ count }: any) => setUnread(count || 0))
  }, [profile, pathname])

  const isPro = profile?.role === 'pro'
  const tabs: [string, string][] = isPro
    ? [['/dashboard', 'Home'], ['/dashboard/requests', 'Requests'], ['/dashboard/availability', 'Schedule'], ['/dashboard/bookings', 'Bookings'], ['/dashboard/messages', 'Messages']]
    : [['/dashboard', 'Home'], ['/dashboard/search', 'Find Pros'], ['/dashboard/circle', 'Circle'], ['/dashboard/bookings', 'Bookings'], ['/dashboard/messages', 'Messages']]
  const desktop: [string, string][] = isPro ? tabs : [...tabs.slice(0, 3), ['/dashboard/neighbors', 'Neighbors'], ...tabs.slice(3)]
  const more: [string, string][] = [
    ...(isPro ? [['/dashboard/profile', 'My profile'] as [string, string]] : [['/dashboard/neighbors', 'Neighbors'] as [string, string]]),
    ['/dashboard/notifications', 'Notifications'], ['/dashboard/referrals', 'Refer & earn'], ['/dashboard/settings', 'Settings'],
  ]
  const on = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href))
  const initial = (profile?.full_name || '?')[0]?.toUpperCase()

  return (
    <div className="min-h-screen bg-[#fbf8f3] flex flex-col">
      <header className="bg-white/90 backdrop-blur border-b border-[#e8e0d5] sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-6">
          <Link href="/dashboard" aria-label="Matcha Home dashboard" className="flex-shrink-0">
            <Image src="/logo.png" alt="Matcha Home" width={160} height={40} className="h-9 w-auto" priority />
          </Link>
          <nav aria-label="Main" className="hidden md:flex items-center gap-1 flex-1">
            {desktop.map(([href, label]) => (
              <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-full text-sm font-medium ${on(href) ? 'bg-[#f0f7ed] text-[#5c7d4e]' : 'text-gray-600 hover:text-[#5c7d4e] hover:bg-[#f7faf5]'}`}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="ml-auto md:ml-0 flex items-center gap-3">
            {profile && hasPlus(profile) && <span className="hidden sm:inline text-xs font-semibold bg-[#f0f7ed] text-[#5c7d4e] px-2.5 py-1 rounded-full">Plus</span>}
            <Link href="/dashboard/notifications" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              className="relative w-10 h-10 rounded-full border border-[#e8e0d5] flex items-center justify-center text-gray-600 hover:text-[#5c7d4e]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
              {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#5c7d4e] text-white text-[10px] font-semibold flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <details className="relative">
              <summary aria-label="Account menu" className="list-none cursor-pointer w-10 h-10 rounded-full bg-[#5c7d4e] text-white flex items-center justify-center font-medium overflow-hidden [&::-webkit-details-marker]:hidden">
                {profile?.avatar_url ? <Image src={profile.avatar_url} alt="" width={40} height={40} className="w-full h-full object-cover" /> : initial}
              </summary>
              <div className="absolute right-0 mt-2 w-56 bg-white border border-[#e8e0d5] rounded-2xl shadow-lg p-2 z-50">
                <p className="px-3 py-2 text-sm font-medium truncate">{profile?.full_name}</p>
                {more.map(([href, label]) => (
                  <Link key={href} href={href} className="block px-3 py-2 rounded-xl text-sm text-gray-700 hover:bg-[#f0f7ed]">{label}</Link>
                ))}
                <div className="px-3 py-2 border-t border-[#f0ebe3] mt-1"><LogoutButton /></div>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-28 md:pb-10 w-full">{children}</main>

      <footer className="hidden md:block border-t border-[#e8e0d5] py-6 text-center text-xs text-gray-500">
        <p>Matcha Home connects clients with independent Pros. No employment relationship is created.</p>
        <p className="mt-1">© {new Date().getFullYear()} Matcha Home</p>
      </footer>

      <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#e8e0d5] flex pb-[env(safe-area-inset-bottom)]">
        {tabs.map(([href, label]) => (
          <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}
            className={`flex-1 py-3 text-center text-[11px] font-medium ${on(href) ? 'text-[#5c7d4e]' : 'text-gray-500'}`}>
            {label.replace('Find Pros', 'Find')}
          </Link>
        ))}
      </nav>
    </div>
  )
}
