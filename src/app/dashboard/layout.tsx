'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import LogoutButton from './logout-button'

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<any>(null)
  const [open, setOpen] = useState(false)
  const [dark, setDark] = useState(false)
  const pathname = usePathname()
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
        .from('profiles')
        .select('full_name, role')
        .eq('id', user.id)
        .single()
      setProfile(data)
    }
    load()

    // Simple dark mode check (you can expand this later)
    const isDark = document.documentElement.classList.contains('dark')
    setDark(isDark)
  }, [router])

  const isPro = profile?.role === 'pro'

  const links = isPro
    ? [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/dashboard/requests', label: 'Requests' },
        { href: '/dashboard/availability', label: 'Availability' },
        { href: '/dashboard/earnings', label: 'Earnings' },
        { href: '/dashboard/settings', label: 'Settings' },
      ]
    : [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/dashboard/search', label: 'Find Pros' },
        { href: '/dashboard/circle', label: 'Your Circle' },
        { href: '/dashboard/bookings', label: 'My Bookings' },
        { href: '/dashboard/messages', label: 'Messages' },
        { href: '/dashboard/referrals', label: 'Referrals' },
        { href: '/dashboard/settings', label: 'Settings' },
      ]

  return (
    <div className={`min-h-screen flex flex-col ${dark ? 'bg-gray-900 text-gray-100' : 'bg-[#fbf8f3] text-gray-900'}`}>
      <header className={`border-b sticky top-0 z-50 ${dark ? 'bg-gray-800 border-gray-700' : 'bg-white border-[#e8e0d5]'}`}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <Image
              src="/logo.png"
              alt="Matcha Home"
              width={140}
              height={36}
              className="h-9 w-auto"
              priority
            />
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium">
            {links.map(link => (
              <Link
                key={link.href}
                href={link.href}
                className={`hover:text-[#5c7d4e] transition ${
                  pathname === link.href
                    ? 'text-[#5c7d4e]'
                    : dark ? 'text-gray-200' : 'text-gray-700'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <LogoutButton />
          </nav>

          <button
            className={`md:hidden text-2xl ${dark ? 'text-gray-200' : 'text-gray-700'}`}
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? '✕' : '☰'}
          </button>
        </div>

        {open && (
          <div className={`md:hidden border-t px-6 py-4 space-y-3 ${dark ? 'bg-gray-800 border-gray-700' : 'bg-white border-gray-200'}`}>
            {links.map(link => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block text-sm font-medium hover:text-[#5c7d4e] ${
                  pathname === link.href ? 'text-[#5c7d4e]' : dark ? 'text-gray-200' : 'text-gray-700'
                }`}
              >
                {link.label}
              </Link>
            ))}
            <div className="pt-2">
              <LogoutButton />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-6 py-8 w-full">
        {children}
      </main>

      <footer className={`border-t py-6 text-center text-xs ${dark ? 'border-gray-700 text-gray-400' : 'border-[#e8e0d5] text-gray-500'}`}>
        <p>Matcha Home connects clients with independent Pros. No employment relationship is created.</p>
        <p className="mt-1">© {new Date().getFullYear()} Matcha Home</p>
      </footer>
    </div>
  )
}