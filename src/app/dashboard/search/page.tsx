'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'

const serviceFilters = [
  { id: 'all', label: 'All' },
  { id: 'available now', label: 'Available Now' },
  { id: 'childcare', label: 'Childcare' },
  { id: 'parent support', label: 'Parent Support' },
  { id: 'household', label: 'Household' },
  { id: 'errands', label: 'Errands' },
  { id: 'meals', label: 'Meals' },
]

export default function SearchPage() {
  const supabase = createClient()
  const [pros, setPros] = useState<any[]>([])
  const [filtered, setFiltered] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [activeService, setActiveService] = useState('all')
  const [sortBy, setSortBy] = useState<'available' | 'name' | 'rate'>('available')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, city, hourly_rate, available_now, bio, avatar_url, last_active')
        .eq('role', 'pro')

      setPros(data || [])
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    let result = [...pros]

    // Search
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(p =>
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q) ||
        (p.bio || '').toLowerCase().includes(q)
      )
    }

    // Service / Available Now filter
    if (activeService === 'available now') {
      result = result.filter(p => p.available_now)
    } else if (activeService !== 'all') {
      result = result.filter(p =>
        (p.bio || '').toLowerCase().includes(activeService) ||
        (p.full_name || '').toLowerCase().includes(activeService)
      )
    }

    // Sort
    if (sortBy === 'available') {
      result.sort((a, b) => (b.available_now ? 1 : 0) - (a.available_now ? 1 : 0))
    } else if (sortBy === 'name') {
      result.sort((a, b) => (a.full_name || '').localeCompare(b.full_name || ''))
    } else if (sortBy === 'rate') {
      result.sort((a, b) => (a.hourly_rate || 0) - (b.hourly_rate || 0))
    }

    setFiltered(result)
  }, [search, activeService, sortBy, pros])

  if (loading) return <p className="p-6">Loading Pros…</p>

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-1">Find Pros</h1>
      <p className="text-sm text-gray-500 mb-4">{filtered.length} Pros</p>

      <input
        type="text"
        placeholder="Search name, city, or keywords…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3 mb-4 text-sm"
      />

      {/* Filters */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-3 -mx-4 px-4 md:mx-0 md:px-0">
        {serviceFilters.map(f => (
          <button
            key={f.id}
            onClick={() => setActiveService(f.id)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border whitespace-nowrap ${
              activeService === f.id
                ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                : 'bg-white border-[#f0ebe3] text-gray-700'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Sort */}
      <div className="flex gap-2 mb-6 text-sm">
        <span className="text-gray-500 self-center">Sort:</span>
        {[
          { id: 'available', label: 'Available' },
          { id: 'name', label: 'Name' },
          { id: 'rate', label: 'Price' },
        ].map(s => (
          <button
            key={s.id}
            onClick={() => setSortBy(s.id as any)}
            className={`px-3 py-1 rounded-full border ${
              sortBy === s.id ? 'bg-[#f0f7ed] border-[#5c7d4e] text-[#5c7d4e]' : 'border-[#f0ebe3]'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500">No Pros match your filters.</p>
          <button
            onClick={() => { setActiveService('all'); setSearch('') }}
            className="mt-3 text-[#5c7d4e] text-sm font-medium"
          >
            Clear filters
          </button>
        </div>
      )}

      <div className="space-y-3">
        {filtered.map(p => (
          <Link
            key={p.id}
            href={`/dashboard/pro/${p.id}`}
            className="block bg-white border border-[#f0ebe3] rounded-2xl p-4 hover:border-[#5c7d4e]"
          >
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-[#f0f7ed] overflow-hidden flex items-center justify-center text-lg font-medium text-[#5c7d4e]">
                {p.avatar_url ? (
                  <Image src={p.avatar_url} alt="" width={56} height={56} className="object-cover" />
                ) : (
                  (p.full_name || 'P')[0]
                )}
              </div>
              <div className="flex-1">
                <div className="flex justify-between items-start">
                  <h2 className="font-semibold">{p.full_name}</h2>
                  {p.available_now && (
                    <span className="text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded-full">
                      Available now
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-600">{p.city} · ${p.hourly_rate}/hr</p>
                {p.last_active && (
                  <p className="text-xs text-gray-500 mt-1">
                    {new Date(p.last_active) > new Date(Date.now() - 86400000)
                      ? 'Active today'
                      : 'Active this week'}
                  </p>
                )}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}