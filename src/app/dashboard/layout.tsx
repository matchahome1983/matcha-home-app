'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import LogoutButton from './logout-button'
import ViewAsToggle from '@/components/view-as-toggle'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [profile, setProfile] = useState<any>(null)
  const [open, setOpen] = useState(false)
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
        .select('full_name, role, avatar_url')
        .eq('id', user.id)
        .single()

      setProfile(data)
    }
    load()
  }, [router])

  const isPro = profile?.role === 'pro'
  const isAdmin = profile?.role === 'admin'

  return (
    <div className="min-h-screen bg-[#fbf8f3] flex flex-col">
      <header className="bg-white border-b border-[#e8e0d5] sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/dashboard" className="flex items-center gap-2 shrink-0">
            <Image
              src="/logo.png"
              alt="Matcha Home"
              width={140}
              height={36}
              className="h-9 w-auto"
              priority
            />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-6 text-sm">
            {isPro ? (
              <>
                <Link href="/dashboard" className="hover:text-[#5c7d4e]">Dashboard</Link>
                <Link href="/dashboard/requests" className="hover:text-[#5c7d4e]">Requests</Link>
                <Link href="/dashboard/availability" className="hover:text-[#5c7d4e]">Availability</Link>
                <Link href="/dashboard/earnings" className="hover:text-[#5c7d4e]">Earnings</Link>
                <Link href="/dashboard/profile" className="hover:text-[#5c7d4e]">Profile</Link>
              </>
            ) : (
              <>
                <Link href="/dashboard" className="hover:text-[#5c7d4e]">Dashboard</Link>
                <Link href="/dashboard/search" className="hover:text-[#5c7d4e]">Find Pros</Link>
                <Link href="/dashboard/circle" className="hover:text-[#5c7d4e]">Your Circle</Link>
                <Link href="/dashboard/bookings" className="hover:text-[#5c7d4e]">My Bookings</Link>
                <Link href="/dashboard/messages" className="hover:text-[#5c7d4e]">Messages</Link>
              </>
            )}
            <Link href="/dashboard/referrals" className="hover:text-[#5c7d4e]">Referrals</Link>
            <Link href="/dashboard/settings" className="hover:text-[#5c7d4e]">Settings</Link>
            {isAdmin && (
              <Link href="/dashboard/admin/users" className="hover:text-[#5c7d4e] font-medium text-amber-700">
                Admin
              </Link>
            )}
          </nav>

          <div className="flex items-center gap-3">
            <ViewAsToggle />
            <LogoutButton />

            {/* Mobile menu button */}
            <button
              onClick={() => setOpen(!open)}
              className="md:hidden p-2"
              aria-label="Menu"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile nav */}
        {open && (
          <div className="md:hidden border-t border-[#e8e0d5] bg-white px-4 py-3 space-y-2">
            {isPro ? (
              <>
                <Link href="/dashboard" className="block py-2" onClick={() => setOpen(false)}>Dashboard</Link>
                <Link href="/dashboard/requests" className="block py-2" onClick={() => setOpen(false)}>Requests</Link>
                <Link href="/dashboard/availability" className="block py-2" onClick={() => setOpen(false)}>Availability</Link>
                <Link href="/dashboard/earnings" className="block py-2" onClick={() => setOpen(false)}>Earnings</Link>
                <Link href="/dashboard/profile" className="block py-2" onClick={() => setOpen(false)}>Profile</Link>
              </>
            ) : (
              <>
                <Link href="/dashboard" className="block py-2" onClick={() => setOpen(false)}>Dashboard</Link>
                <Link href="/dashboard/search" className="block py-2" onClick={() => setOpen(false)}>Find Pros</Link>
                <Link href="/dashboard/circle" className="block py-2" onClick={() => setOpen(false)}>Your Circle</Link>
                <Link href="/dashboard/bookings" className="block py-2" onClick={() => setOpen(false)}>My Bookings</Link>
                <Link href="/dashboard/messages" className="block py-2" onClick={() => setOpen(false)}>Messages</Link>
              </>
            )}
            <Link href="/dashboard/referrals" className="block py-2" onClick={() => setOpen(false)}>Referrals</Link>
            <Link href="/dashboard/settings" className="block py-2" onClick={() => setOpen(false)}>Settings</Link>
            {isAdmin && (
              <Link href="/dashboard/admin/users" className="block py-2 text-amber-700 font-medium" onClick={() => setOpen(false)}>
                Admin
              </Link>
            )}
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
Replace the entire contents of src/app/dashboard/layout.tsx with the code above.

Make sure you already created the src/components/view-as-toggle.tsx file from the previous message. After you commit and push, the toggle will appear in the header for admin users, and the “Admin” link will show in the nav.

