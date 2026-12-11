'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import {
  CalendarCheck,
  ChevronRight,
  Clock,
  Heart,
  MessageCircle,
  Search,
  Sparkles,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { isHidden } from '@/lib/plans'
import { dayLabel, formatTimeMs, ymdInTz } from '@/lib/scheduling'

const greet = () => {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'
}

export default function DashboardPage() {
  const supabase = createClient()
  const [profile, setProfile] = useState<any>(null)
  const [pros, setPros] = useState<any[]>([])
  const [next, setNext] = useState<any>(null)
  const [pending, setPending] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const {
        data: { user },
      } = await supabase.auth.getUser()
      if (!user) return

      const { data: me } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single()
      setProfile(me)
      const isPro = me?.role === 'pro'

      const bk = await supabase
        .from('bookings')
        .select('id, start_time, status, client_id, pro_id')
        .eq(isPro ? 'pro_id' : 'client_id', user.id)
        .in('status', ['pending', 'confirmed'])
        .gte('start_time', new Date(Date.now() - 3600000).toISOString())
        .order('start_time')
        .limit(1)

      const b = bk.data?.[0]
      if (b) {
        const { data: other } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', isPro ? b.client_id : b.pro_id)
          .single()
        setNext({ ...b, with: other?.full_name })
      }

      if (isPro) {
        const { count } = await supabase
          .from('bookings')
          .select('id', { count: 'exact', head: true })
          .eq('pro_id', user.id)
          .eq('status', 'pending')
        setPending(count || 0)
      } else {
        const { data } = await supabase
          .from('profiles')
          .select(
            'id, full_name, city, hourly_rate, avatar_url, available_now, deactivated, paused_at, resume_on'
          )
          .eq('role', 'pro')
          .eq('available_now', true)
          .limit(8)
        setPros((data || []).filter((p: any) => !isHidden(p)))
      }

      setLoading(false)
    }

    load()
  }, [])

  const isPro = profile?.role === 'pro'
  const first = profile?.full_name?.split(' ')[0]
  const when = next
    ? `${dayLabel(ymdInTz(Date.parse(next.start_time)), ymdInTz(Date.now()))} · ${formatTimeMs(
        Date.parse(next.start_time)
      )}`
    : ''

  const tiles: {
    href: string
    title: string
    sub: string
    Icon: React.ComponentType<{ className?: string }>
    badge?: number
  }[] = isPro
    ? [
        {
          href: '/dashboard/requests',
          title: 'Requests',
          sub: 'Accept or decline',
          Icon: Sparkles,
          badge: pending,
        },
        {
          href: '/dashboard/availability',
          title: 'Schedule',
          sub: 'Set your hours & live status',
          Icon: Clock,
        },
        {
          href: '/dashboard/bookings',
          title: 'Bookings',
          sub: 'Upcoming & check-ins',
          Icon: CalendarCheck,
        },
        {
          href: '/dashboard/messages',
          title: 'Messages',
          sub: 'Talk to families',
          Icon: MessageCircle,
        },
      ]
    : [
        {
          href: '/dashboard/search',
          title: 'Find Pros',
          sub: 'Filter by day, price & service',
          Icon: Search,
        },
        {
          href: '/dashboard/circle',
          title: 'Your Circle',
          sub: 'Rebook trusted favorites',
          Icon: Heart,
        },
        {
          href: '/dashboard/bookings',
          title: 'My Bookings',
          sub: 'Upcoming & past visits',
          Icon: CalendarCheck,
        },
        {
          href: '/dashboard/messages',
          title: 'Messages',
          sub: 'Chat with your Pros',
          Icon: MessageCircle,
        },
      ]

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      {/* Hero Banner */}
      <section className="rounded-3xl bg-gradient-to-br from-[#2d5a3c] via-[#3b6e4c] to-[#23472f] text-white p-6 sm:p-8 shadow-xs">
        {profile ? (
          <>
            <p className="text-xs font-semibold uppercase tracking-wider text-white/75">
              {isPro ? 'Pro Workspace' : 'Granite Bay Family Hub'}
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight mt-1">
              {greet()}
              {first ? `, ${first}` : ''}
            </h1>
            <p className="mt-2 text-sm sm:text-base text-white/85 max-w-xl">
              {isPro
                ? pending
                  ? `You have ${pending} booking request${
                      pending > 1 ? 's' : ''
                    } waiting for your response.`
                  : 'No new requests right now—keep your availability fresh for local families.'
                : 'Reliable local childcare, household help, and errands—backed by neighbors you trust.'}
            </p>

            <div className="flex flex-wrap gap-3 mt-6">
              {isPro ? (
                <>
                  <Link
                    href="/dashboard/requests"
                    className="bg-white text-[#23472f] hover:bg-white/95 px-5 py-2.5 rounded-full text-sm font-semibold transition"
                  >
                    {pending ? `Review requests (${pending})` : 'View requests'}
                  </Link>
                  <Link
                    href="/dashboard/availability"
                    className="border border-white/40 hover:bg-white/10 px-5 py-2.5 rounded-full text-sm font-semibold transition"
                  >
                    Update schedule
                  </Link>
                </>
              ) : (
                <>
                  <Link
                    href="/dashboard/search"
                    className="bg-white text-[#23472f] hover:bg-white/95 px-5 py-2.5 rounded-full text-sm font-semibold transition"
                  >
                    Find a Pro
                  </Link>
                  <Link
                    href="/dashboard/search?now=1"
                    className="border border-white/40 hover:bg-white/10 px-5 py-2.5 rounded-full text-sm font-semibold transition"
                  >
                    Who’s available now
                  </Link>
                </>
              )}
            </div>
          </>
        ) : (
          <div className="h-28 rounded-2xl bg-white/10 animate-pulse" />
        )}
      </section>

      {/* Next Upcoming Booking Pill Card */}
      {next && (
        <Link
          href="/dashboard/bookings"
          className="flex items-center justify-between gap-4 bg-surface border border-line hover:border-matcha/50 rounded-2xl p-4 sm:p-5 transition"
        >
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-matcha">
              <span className="h-2 w-2 rounded-full bg-matcha" />
              Next booking · {next.status}
            </span>
            <p className="font-semibold text-base mt-1 truncate">
              {when}
              {next.with ? ` with ${next.with}` : ''}
            </p>
          </div>
          <span className="h-10 w-10 rounded-full bg-surface-subtle flex items-center justify-center shrink-0 text-ink">
            <ChevronRight className="h-5 w-5" />
          </span>
        </Link>
      )}

      {/* Available Now Strip for Families */}
      {!isPro && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl sm:text-2xl font-semibold">Available now</h2>
              <p className="text-xs text-muted">Ready for local requests today</p>
            </div>
            <Link
              href="/dashboard/search?now=1"
              className="text-sm text-matcha font-semibold hover:underline"
            >
              View all
            </Link>
          </div>

          {loading ? (
            <div className="flex gap-3 overflow-hidden">
              <div className="h-36 w-60 rounded-2xl bg-surface border border-line animate-pulse shrink-0" />
              <div className="h-36 w-60 rounded-2xl bg-surface border border-line animate-pulse shrink-0" />
            </div>
          ) : pros.length === 0 ? (
            <div className="bg-surface border border-line rounded-2xl p-6 text-center">
              <p className="text-sm text-muted">No Pros are marked available right this minute.</p>
              <Link
                href="/dashboard/search"
                className="inline-block mt-2.5 text-sm text-matcha font-semibold hover:underline"
              >
                Browse all Pros & upcoming times
              </Link>
            </div>
          ) : (
            <div className="flex gap-3.5 overflow-x-auto pb-2 -mx-4 px-4 sm:mx-0 sm:px-0">
              {pros.map((p) => (
                <Link
                  key={p.id}
                  href={`/dashboard/pro/${p.id}`}
                  className="flex-shrink-0 w-60 bg-surface border border-line hover:border-matcha/50 rounded-2xl p-4 transition flex flex-col justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-sage-soft overflow-hidden flex items-center justify-center font-semibold text-matcha shrink-0">
                      {p.avatar_url ? (
                        <Image
                          src={p.avatar_url}
                          alt={p.full_name || 'Pro'}
                          width={48}
                          height={48}
                          className="object-cover w-full h-full"
                        />
                      ) : (
                        (p.full_name || 'P')[0]
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-sm truncate">{p.full_name}</p>
                      <p className="text-xs text-muted truncate tabular-nums">
                        {p.city || 'Granite Bay'}
                        {p.hourly_rate ? ` · $${p.hourly_rate}/hr` : ''}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs bg-sage-soft text-matcha font-semibold px-2.5 py-1 rounded-full">
                      <span className="h-1.5 w-1.5 rounded-full bg-matcha animate-pulse" />
                      Available now
                    </span>
                    <span className="text-xs font-semibold text-matcha">Book →</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Primary Action Tiles */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4">
        {tiles.map(({ href, title, sub, Icon, badge }) => (
          <Link
            key={href}
            href={href}
            className="bg-surface border border-line hover:border-matcha/50 rounded-2xl p-5 transition group"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="w-10 h-10 rounded-xl bg-sage-soft text-matcha flex items-center justify-center group-hover:scale-105 transition">
                <Icon className="h-5 w-5" />
              </span>
              {!!badge && badge > 0 && (
                <span className="px-2.5 py-0.5 rounded-full bg-matcha text-matcha-foreground text-xs font-bold tabular-nums">
                  {badge}
                </span>
              )}
            </div>
            <p className="font-semibold text-base">{title}</p>
            <p className="text-xs sm:text-sm text-muted mt-0.5">{sub}</p>
          </Link>
        ))}
      </section>
    </div>
  )
}