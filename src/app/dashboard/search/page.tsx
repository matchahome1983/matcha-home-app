'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'
import Image from 'next/image'

const filters = ['all', 'available now', 'childcare', 'parent support', 'household', 'errands', 'meals']

function AddCircleButton({ proId }: { proId: string }) {
  const supabase = createClient()
  const [added, setAdded] = useState(false)

  async function add(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    const { error } = await supabase.from('circle_members').insert({ client_id: user.id, pro_id: proId })
    if (!error) setAdded(true)
  }

  return (
    <button
      onClick={add}
      className="text-xs border border-[#5c7d4e] text-[#5c7d4e] px-3 py-1 rounded-full"
    >
      {added ? 'Added' : 'Add to Circle'}
    </button>
  )
}

export default function SearchPage() {
  const supabase = createClient()
  const [pros, setPros] = useState<any[]>([])
  const [filtered, setFiltered] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [activeFilter, setActiveFilter] = useState('all')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, city, hourly_rate, available_now, bio, avatar_url, last_active')
        .eq('role', 'pro')
        .order('available_now', { ascending: false })

      setPros(data || [])
      setFiltered(data || [])
      setLoading(false)
    }
    load()
  }, [])

  useEffect(() => {
    let result = pros
    if (search.trim()) {
      const q = search.toLowerCase()
      result = result.filter(p =>
        (p.full_name || '').toLowerCase().includes(q) ||
        (p.city || '').toLowerCase().includes(q)
      )
    }
    if (activeFilter === 'available now') {
      result = result.filter(p => p.available_now)
    } else if (activeFilter !== 'all') {
      result = result.filter(p =>
        (p.bio || '').toLowerCase().includes(activeFilter)
      )
    }
    setFiltered(result)
  }, [search, activeFilter, pros])

  if (loading) return <p className="p-6">Loading Pros…</p>

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-4">Find Pros</h1>
      <p className="text-sm text-gray-500 mb-4">{filtered.length} Pros</p>

      <input
        type="text"
        placeholder="Search name or city…"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full border border-[#f0ebe3] rounded-xl px-4 py-3 mb-4 text-sm"
      />

      <div className="flex gap-2 overflow-x-auto pb-3 mb-6 -mx-4 px-4 md:mx-0 md:px-0">
        {filters.map(f => (
          <button
            key={f}
            onClick={() => setActiveFilter(f)}
            className={`flex-shrink-0 px-4 py-2 rounded-full text-sm font-medium border ${
              activeFilter === f
                ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                : 'bg-white border-[#f0ebe3] text-gray-700'
            }`}
          >
            {f === 'parent support' ? 'Parent Support' : f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-gray-500 text-center py-10">No Pros match your filters.</p>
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
                <div className="mt-2">
                  <AddCircleButton proId={p.id} />
                </div>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}