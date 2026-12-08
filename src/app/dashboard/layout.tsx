'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import LogoutButton from './logout-button'
import Image from 'next/image'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [user, setUser] = useState<any>(null)
  const [profile, setProfile] = useState<any>(null)
  const [open, setOpen] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        window.location.href = '/login'
        return
      }
      setUser(user)

      const { data } = await supabase
        .from('profiles')
        .select('full_name, role')
        .eq('id', user.id)
        .single()
      setProfile(data)
    }
    load()
  }, [])

  const isPro = profile?.role === 'pro'

  const navLinks = isPro
    ? [
        { href: '/dashboard', label: 'Dashboard' },
        { href: '/dashboard/requests', label: 'Requests' },
        { href: '/dashboard/availability', label: 'Availability' },
        { href: '/dashboard/bookings', label: 'Bookings' },
        { href: '/dashboard/messages', label: 'Messages' },
        { href: '/dashboard/profile', label: 'Profile' },
        { href: '/dashboard/referrals', label: 'Referrals' },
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
    <div className="min-h-screen bg-[#fbf8f3] flex flex-col">
      <header className="bg-white border-b border-[#e8e0d5] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="Matcha Home"
              width={160}
              height={40}
              className="h-8 sm:h-10 w-auto"
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm">
            {navLinks.map((link) => (
              <Link key={link.href} href={link.href} className="hover:text-[#5c7d4e]">
                {link.label}
              </Link>
            ))}
            <LogoutButton />
          </nav>

          {/* Mobile menu button */}
          <button
            className="md:hidden border border-[#e8e0d5] rounded-lg w-10 h-10 text-xl flex items-center justify-center"
            onClick={() => setOpen(!open)}
            aria-label="Menu"
          >
            {open ? '✕' : '☰'}
          </button>
        </div>

        {/* Mobile menu */}
        {open && (
          <div className="md:hidden border-t border-[#e8e0d5] bg-white px-4 py-2 flex flex-col">
            {navLinks.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="py-3 border-b border-[#f0ebe3] last:border-0 hover:text-[#5c7d4e]"
                onClick={() => setOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            <div className="py-3">
              <LogoutButton />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-8 w-full">
        {children}
      </main>

      <footer className="border-t border-[#e8e0d5] py-6 text-center text-xs text-gray-500">
        <p>Matcha Home connects clients with independent Pros. No employment relationship is created.</p>
        <p className="mt-1">© {new Date().getFullYear()} Matcha Home</p>
      </footer>
    </div>
  )
}