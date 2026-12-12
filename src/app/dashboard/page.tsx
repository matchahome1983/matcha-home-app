'use client'

import { useEffect, useState, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

export default function DashboardPage() {
  const [profile, setProfile] = useState<any>(null)
  const [pros, setPros] = useState<any[]>([])
  const [activeBookings, setActiveBookings] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [circled, setCircled] = useState<Record<string, boolean>>({})

  const [tab, setTab] = useState<'search' | 'describe'>('search')
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0])
  const [time, setTime] = useState('9:00 AM')
  const [duration, setDuration] = useState('3')
  const [service, setService] = useState('')
  const [people, setPeople] = useState('2')
  const [location, setLocation] = useState('Granite Bay')
  const [tellUs, setTellUs] = useState('')
  const [parsing, setParsing] = useState(false)

  const dateInputRef = useRef<HTMLInputElement>(null)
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
        .select('id, full_name, city, hourly_rate, avatar_url, available_now, years_experience, families_helped')
        .eq('role', 'pro')
        .order('available_now', { ascending: false })
        .limit(8)

      setPros(data || [])

      const { data: bookings } = await supabase
        .from('bookings')
        .select('id, status, start_time, notes, pro_id')
        .eq('client_id', user.id)
        .in('status', ['pending', 'confirmed'])
        .order('start_time', { ascending: true })
        .limit(3)
      setActiveBookings(bookings || [])

      setLoading(false)
    }
    load()
  }, [router])

  if (loading) return <div className="p-8 text-center text-gray-500">Loading…</div>
  if (!profile) return null

  const isPro = profile.role === 'pro'
  const showPeople = service === 'Childcare'

  const quickFilters = [
    { label: 'Available Now', value: 'now' },
    { label: 'Parent Support', value: 'Parent Support' },
    { label: 'Childcare', value: 'Childcare' },
    { label: 'Laundry & Dishes', value: 'Laundry & Dishes' },
    { label: 'Simple Meal Prep', value: 'Simple Meal Prep' },
    { label: 'Errands', value: 'Errands' },
    { label: 'Party Help', value: 'Party Help' },
  ]

  async function toggleCircle(proId: string, e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const currentlyCircled = circled[proId]
    setCircled(prev => ({ ...prev, [proId]: !currentlyCircled }))

    if (currentlyCircled) {
      await supabase.from('circle_members').delete().eq('client_id', user.id).eq('pro_id', proId)
    } else {
      await supabase.from('circle_members').insert({ client_id: user.id, pro_id: proId })
    }
  }

  async function handleDescribe() {
    if (!tellUs.trim()) return
    setParsing(true)
    try {
      const res = await fetch('/api/parse-need', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: tellUs }),
      })
      const filters = await res.json()
      const params = new URLSearchParams()
      if (filters.service) params.set('service', filters.service)
      if (filters.location) params.set('location', filters.location)
      if (filters.people) params.set('people', String(filters.people))
      if (filters.keywords?.length) params.set('q', filters.keywords.join(' '))
      else params.set('q', tellUs)
      router.push(`/dashboard/search?${params.toString()}`)
    } catch {
      router.push(`/dashboard/search?q=${encodeURIComponent(tellUs)}`)
    } finally {
      setParsing(false)
    }
  }

  function openCalendar() {
    dateInputRef.current?.showPicker?.()
    dateInputRef.current?.focus()
    dateInputRef.current?.click()
  }

  const displayDate = new Date(date + 'T00:00:00').toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  })

  return (
    <div className="max-w-6xl mx-auto px-4">
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 mb-8">
        <div className="flex justify-center gap-2 mb-6">
          <button
            onClick={() => setTab('search')}
            className={`px-5 py-2 rounded-full text-sm font-medium ${
              tab === 'search' ? 'bg-[#5c7d4e] text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Search
          </button>
          <button
            onClick={() => setTab('describe')}
            className={`px-5 py-2 rounded-full text-sm font-medium ${
              tab === 'describe' ? 'bg-[#5c7d4e] text-white' : 'bg-gray-100 text-gray-700'
            }`}
          >
            Describe in your own words
          </button>
        </div>

        {tab === 'search' ? (
          <div className="flex flex-col items-center">
            <div className="flex flex-wrap items-center justify-center gap-3 w-full max-w-5xl">
              <div className="relative">
                <input
                  ref={dateInputRef}
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="absolute opacity-0 pointer-events-none w-0 h-0"
                />
                <button
                  type="button"
                  onClick={openCalendar}
                  className="border border-gray-300 rounded-xl px-4 py-3 text-sm flex items-center gap-2 bg-white min-w-[130px] hover:bg-gray-50"
                >
                  <svg className="w-4 h-4 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                  <span>{displayDate}</span>
                </button>
              </div>

              <select
                value={time}
                onChange={e => setTime(e.target.value)}
                className="border border-gray-300 rounded-xl px-4 py-3 text-sm"
              >
                <option>9:00 AM</option>
                <option>10:00 AM</option>
                <option>11:00 AM</option>
                <option>12:00 PM</option>
                <option>1:00 PM</option>
                <option>2:00 PM</option>
                <option>3:00 PM</option>
                <option>4:00 PM</option>
                <option>5:00 PM</option>
                <option>6:00 PM</option>
                <option>7:00 PM</option>
              </select>

              <select
                value={duration}
                onChange={e => setDuration(e.target.value)}
                className="border border-gray-300 rounded-xl px-4 py-3 text-sm"
              >
                {[1,2,3,4,5,6,7,8,9].map(h => (
                  <option key={h} value={h}>{h} {h === 1 ? 'hour' : 'hours'}</option>
                ))}
              </select>

              {showPeople && (
                <select
                  value={people}
                  onChange={e => setPeople(e.target.value)}
                  className="border border-gray-300 rounded-xl px-4 py-3 text-sm"
                >
                  <option value="1">1 person</option>
                  <option value="2">2 people</option>
                  <option value="3">3 people</option>
                  <option value="4+">4+ people</option>
                </select>
              )}

              <select
                value={service}
                onChange={e => setService(e.target.value)}
                className="border border-gray-300 rounded-xl px-4 py-3 text-sm"
              >
                <option value="">Any service</option>
                <option value="Childcare">Childcare</option>
                <option value="Parent Support">Parent Support</option>
                <option value="House Refresh">House Refresh</option>
                <option value="Laundry & Dishes">Laundry & Dishes</option>
                <option value="Simple Meal Prep">Simple Meal Prep</option>
                <option value="Errands">Errands</option>
                <option value="Party Help">Party Help</option>
                <option value="Tutoring">Tutoring</option>
              </select>

              <input
                type="text"
                placeholder="City or neighborhood"
                value={location}
                onChange={e => setLocation(e.target.value)}
                className="border border-gray-300 rounded-xl px-4 py-3 text-sm flex-1 min-w-[180px]"
              />
              <Link
                href={`/dashboard/search?service=${service}&date=${date}&time=${time}&duration=${duration}&location=${location}&people=${people}`}
                className="bg-[#5c7d4e] text-white px-6 py-3 rounded-xl font-medium hover:bg-[#4a6840]"
              >
                Let’s go
              </Link>
            </div>
            <p className="text-xs text-gray-400 mt-3">
              It looks like you’re near Granite Bay. Not correct?{' '}
              <button className="text-[#5c7d4e] underline">Update location</button>
            </p>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row gap-3 max-w-3xl mx-auto">
            <input
              type="text"
              placeholder="Tell us what you need (e.g. help with aging parents at home…)"
              value={tellUs}
              onChange={e => setTellUs(e.target.value)}
              className="flex-1 border border-gray-300 rounded-xl px-4 py-3 text-sm"
            />
            <button
              onClick={handleDescribe}
              disabled={parsing || !tellUs.trim()}
              className="bg-[#5c7d4e] text-white px-8 py-3 rounded-xl font-medium hover:bg-[#4a6840] disabled:opacity-50"
            >
              {parsing ? 'Finding…' : 'Find Pros'}
            </button>
          </div>
        )}
      </div>

      <div className="flex flex-wrap justify-center gap-2 mb-6">
        {quickFilters.map(f => (
          <Link
            key={f.value}
            href={`/dashboard/search?service=${f.value === 'now' ? '' : f.value}&now=${f.value === 'now' ? '1' : ''}`}
            className="px-4 py-2 bg-[#f0f7ed] text-[#5c7d4e] rounded-full text-sm font-medium hover:bg-[#e0ead8]"
          >
            {f.label}
          </Link>
        ))}
      </div>

      {!isPro && activeBookings.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Your active requests</h2>
          <div className="space-y-3">
            {activeBookings.map(b => (
              <div key={b.id} className="bg-white border border-gray-200 rounded-xl p-5 flex items-center justify-between">
                <div>
                  <p className="font-medium">Booking request</p>
                  <p className="text-sm text-gray-600 mt-1">
                    {new Date(b.start_time).toLocaleString()} · {b.status}
                  </p>
                  {b.notes && <p className="text-sm text-gray-500 mt-1">{b.notes}</p>}
                </div>
                <Link href={`/dashboard/bookings/${b.id}`} className="text-sm text-[#5c7d4e] font-medium">
                  View
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {!isPro && (
        <div className="flex justify-center mb-10">
          <Link
            href="/dashboard/bundles"
            className="inline-flex items-center gap-2 bg-[#f0f7ed] text-[#5c7d4e] px-5 py-3 rounded-xl font-medium hover:bg-[#e0ead8]"
          >
            Create a custom bundle
          </Link>
        </div>
      )}

      {!isPro && (
        <>
          <div className="flex items-center justify-between mb-5">
            <h2 className="text-2xl font-semibold">Available now</h2>
            <Link href="/dashboard/search?now=1" className="text-sm text-[#5c7d4e] hover:underline">
              View all
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {pros.map((p) => (
              <Link
                key={p.id}
                href={`/dashboard/pro/${p.id}`}
                className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg hover:-translate-y-1 transition-all duration-200 block relative"
              >
                <div className="h-44 bg-gray-100 relative">
                  {p.avatar_url ? (
                    <Image src={p.avatar_url} alt={p.full_name || ''} fill className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-4xl text-gray-400">
                      {(p.full_name || 'P').charAt(0)}
                    </div>
                  )}
                  {p.available_now && (
                    <span className="absolute top-3 left-3 bg-green-600 text-white text-xs font-medium px-2 py-1 rounded-full">
                      Available Now
                    </span>
                  )}
                  <button
                    onClick={(e) => toggleCircle(p.id, e)}
                    className="absolute top-3 right-3 w-8 h-8 rounded-full bg-white/90 flex items-center justify-center text-lg hover:bg-white"
                  >
                    {circled[p.id] ? '♥' : '♡'}
                  </button>
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-base truncate">{p.full_name}</h3>
                  <div className="flex items-center gap-1 mt-1 text-sm">
                    <span className="text-yellow-500">★★★★★</span>
                    <span className="text-gray-500 text-xs">12 reviews</span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    {p.city || 'Local'} {p.hourly_rate ? `· $${p.hourly_rate}/hr` : ''}
                  </p>
                  {p.years_experience && (
                    <p className="text-xs text-gray-500 mt-1">{p.years_experience}+ years experience</p>
                  )}
                  {p.families_helped && (
                    <p className="text-xs text-gray-500">Helped {p.families_helped} families</p>
                  )}
                  <div className="flex flex-wrap gap-2 mt-3">
                    {['9:00 AM', '12:00 PM', '3:00 PM'].map(t => (
                      <span key={t} className="text-xs bg-[#5c7d4e] text-white px-3 py-1.5 rounded-full">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}

      {isPro && (
        <div className="grid sm:grid-cols-2 gap-4 mt-6">
          <Link href="/dashboard/requests" className="bg-white border rounded-xl p-6 hover:border-[#5c7d4e]">
            <h3 className="font-semibold">Requests</h3>
            <p className="text-sm text-gray-500 mt-1">Incoming booking requests</p>
          </Link>
          <Link href="/dashboard/availability" className="bg-white border rounded-xl p-6 hover:border-[#5c7d4e]">
            <h3 className="font-semibold">Availability</h3>
            <p className="text-sm text-gray-500 mt-1">Set your hours</p>
          </Link>
        </div>
      )}
    </div>
  )
}