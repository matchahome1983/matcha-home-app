'use client'

import ToastProvider from '@/components/toast'
import SwRegister from '@/components/sw-register'
import InstallPrompt from '@/components/install-prompt'
import ResumeNext from '@/components/resume-next'
import CompareBar from '@/components/compare-bar'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'
import { usePathname, useRouter } from 'next/navigation'
import Logo from '@/components/logo'
import LogoutButton from './logout-button'
import { hasPlus } from '@/lib/plans'
import { applyProfileFromMetadata } from '@/lib/profile-setup'
import ViewAsToggle from '@/components/view-as-toggle'
import { useEffectiveRole } from '@/lib/view-as'
import { IconBell, IconCalendar, IconChat, IconHeart, IconHome, IconSearch } from '@/components/icons'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<any>(null)
  const [unread, setUnread] = useState(0)
  const [unreadMsgs, setUnreadMsgs] = useState(0)
  const supabase = createClient()
  const pathname = usePathname()
  const router = useRouter()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { window.location.href = '/login'; return }
      let { data } = await supabase.from('profiles').select('*').eq('id', user.id).single()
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

  // Unread messages for the badge on the Messages tab. Refreshes on new messages and when a chat is opened.
  useEffect(() => {
    if (!profile?.id) return
    const count = () => supabase.from('messages').select('id', { count: 'exact', head: true }).eq('receiver_id', profile.id).is('read_at', null)
      .then(({ count: n }: any) => setUnreadMsgs(n || 0))
    count()
    const ch = supabase.channel(`unread-${profile.id}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: `receiver_id=eq.${profile.id}` }, count).subscribe()
    window.addEventListener('matcha:messages-read', count)
    return () => { window.removeEventListener('matcha:messages-read', count); supabase.removeChannel(ch) }
  }, [profile?.id])

  const role = useEffectiveRole(profile)
  const isPro = role === 'pro'
  const isAdmin = profile?.role === 'admin'
  type Tab = [string, string, (p: { className?: string }) => React.ReactElement]
  const tabs: Tab[] = isPro
    ? [['/dashboard', 'Home', IconHome], ['/dashboard/requests', 'Requests', IconBell], ['/dashboard/availability', 'Schedule', IconCalendar], ['/dashboard/bookings', 'Bookings', IconCalendar], ['/dashboard/messages', 'Messages', IconChat]]
    : [['/dashboard', 'Home', IconHome], ['/dashboard/search', 'Find', IconSearch], ['/dashboard/circle', 'Circle', IconHeart], ['/dashboard/bookings', 'Bookings', IconCalendar], ['/dashboard/messages', 'Messages', IconChat]]
  const desktop: [string, string][] = isPro
    ? tabs.map(t => [t[0], t[1]])
    : [['/dashboard', 'Home'], ['/dashboard/search', 'Find Pros'], ['/dashboard/circle', 'Your Circle'], ['/dashboard/neighbors', 'Neighbors'], ['/dashboard/bookings', 'Bookings'], ['/dashboard/messages', 'Messages']]
  const more: [string, string][] = [
    ...(isPro ? [['/dashboard/profile', 'My profile'] as [string, string]] : [['/dashboard/neighbors', 'Neighbors'] as [string, string]]),
    ...(isAdmin ? [['/dashboard/admin/pro-queue', 'Admin: Pro approvals'] as [string, string], ['/dashboard/admin/users', 'Admin: users'] as [string, string], ['/dashboard/admin/reports', 'Admin: reports'] as [string, string], ['/dashboard/admin/tools', 'Admin: tools'] as [string, string]] : []),
    ['/dashboard/more', 'Tools'], ['/dashboard/notifications', 'Notifications'], ['/dashboard/referrals', 'Refer & earn'], ['/dashboard/settings', 'Settings'],
  ]
  const on = (href: string) => (href === '/dashboard' ? pathname === href : pathname.startsWith(href))
  const initial = (profile?.full_name || '?')[0]?.toUpperCase()

  return (
    <ToastProvider>
    <div className="min-h-screen bg-canvas flex flex-col">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:bg-surface focus:text-ink focus:px-4 focus:py-2 focus:rounded-full focus:shadow-lg">Skip to content</a>
      <SwRegister />
      <header className="bg-surface/95 backdrop-blur border-b border-line sticky top-0 z-40 pt-[env(safe-area-inset-top)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center gap-8">
          <Link href="/dashboard" aria-label="Matcha Home home" className="flex-shrink-0"><Logo /></Link>
          <nav aria-label="Main" className="hidden md:flex items-center gap-1 flex-1">
            {desktop.map(([href, label]) => (
              <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}
                className={`px-3.5 py-2 rounded-full text-sm font-medium ${on(href) ? 'bg-sage-soft text-matcha' : 'text-muted hover:text-ink hover:bg-surface-subtle'}`}>{label}{href === '/dashboard/messages' && unreadMsgs > 0 && <span className="ml-1.5 inline-flex min-w-[18px] h-[18px] px-1 rounded-full bg-matcha text-matcha-foreground text-[10px] font-semibold items-center justify-center align-middle" aria-label={`${unreadMsgs} unread messages`}>{unreadMsgs > 99 ? '99+' : unreadMsgs}</span>}</Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-2.5">
            <div className="hidden lg:block"><ViewAsToggle /></div>
            {profile && hasPlus(profile) && <span className="hidden sm:inline text-xs font-semibold bg-sage-soft text-matcha px-2.5 py-1 rounded-full">Plus</span>}
            <Link href="/dashboard/notifications" aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
              className="relative w-10 h-10 rounded-full border border-line flex items-center justify-center text-muted hover:text-ink">
              <IconBell />
              {unread > 0 && <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-matcha text-matcha-foreground text-[10px] font-semibold flex items-center justify-center">{unread > 9 ? '9+' : unread}</span>}
            </Link>
            <details className="relative">
              <summary aria-label="Account menu" className="list-none w-10 h-10 rounded-full bg-matcha text-matcha-foreground flex items-center justify-center font-semibold overflow-hidden [&::-webkit-details-marker]:hidden">
                {profile?.avatar_url ? <Image src={profile.avatar_url} alt="" width={40} height={40} className="w-full h-full object-cover" /> : initial}
              </summary>
              <div className="absolute right-0 mt-2 w-56 bg-surface border border-line rounded-2xl shadow-lg p-2 z-50">
                <p className="px-3 py-2 text-sm font-semibold truncate">{profile?.full_name}</p>
                {more.map(([href, label]) => <Link key={href} href={href} className="block px-3 py-2 rounded-xl text-sm text-ink hover:bg-surface-subtle">{label}</Link>)}
                <div className="px-3 py-2 border-t border-line mt-1"><LogoutButton /></div>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main id="main" tabIndex={-1} className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-28 md:pb-12 w-full"><InstallPrompt />{children}</main>

      <CompareBar />
      <ResumeNext />
      <footer className="hidden md:block border-t border-line py-6 text-center text-xs text-muted">
        <p>Matcha Home connects clients with independent Pros. No employment relationship is created.</p>
        <p className="mt-1">© {new Date().getFullYear()} Matcha Home</p>
      </footer>

      <nav aria-label="Main" className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-surface border-t border-line flex pb-[env(safe-area-inset-bottom)]">
        {tabs.map(([href, label, Icon]) => (
          <Link key={href} href={href} aria-current={on(href) ? 'page' : undefined}
            className={`flex-1 pt-2.5 pb-2 flex flex-col items-center gap-0.5 text-[11px] font-medium ${on(href) ? 'text-matcha' : 'text-muted'}`}>
            <span className="relative"><Icon className="w-5 h-5" />{href === '/dashboard/messages' && unreadMsgs > 0 && <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-matcha text-matcha-foreground text-[10px] font-semibold flex items-center justify-center" aria-label={`${unreadMsgs} unread messages`}>{unreadMsgs > 99 ? '99+' : unreadMsgs}</span>}</span>{label}
          </Link>
        ))}
      </nav>
    </div>
    </ToastProvider>
  )
}
