'use client'

import { Suspense, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

const PREFERENCES = [
  'Companionship',
  'Household tasks',
  'Mobility assistance',
  'Personal care',
  'Comfortable with pets',
  'Reliable transportation',
  'Non-smoker',
  'College educated',
]

function SearchContent() {
  const searchParams = useSearchParams()
  const [pros, setPros] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPrefs, setSelectedPrefs] = useState<string[]>([])

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, city, hourly_rate, avatar_url, available_now, years_experience, families_helped, preferences')
        .eq('role', 'pro')
        .order('available_now', { ascending: false })

      setPros(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = pros.filter(p => {
    if (selectedPrefs.length === 0) return true
    const prefs = p.preferences || []
    return selectedPrefs.every(pref => prefs.includes(pref))
  })

  function togglePref(pref: string) {
    setSelectedPrefs(prev =>
      prev.includes(pref) ? prev.filter(x => x !== pref) : [...prev, pref]
    )
  }

  if (loading) return <div className="p-8 text-center">Loading…</div>

  return (
    <div className="max-w-6xl mx-auto px-4">
      <h1 className="text-2xl font-semibold mb-6">Find Pros</h1>

      <div className="mb-6">
        <p className="text-sm font-medium mb-2">Can help with</p>
        <div className="flex flex-wrap gap-2">
          {PREFERENCES.map(pref => (
            <button
              key={pref}
              onClick={() => togglePref(pref)}
              className={`px-3 py-1.5 rounded-full text-sm border ${
                selectedPrefs.includes(pref)
                  ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                  : 'bg-white border-gray-300 text-gray-700'
              }`}
            >
              {pref}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {filtered.map(p => (
          <Link
            key={p.id}
            href={`/dashboard/pro/${p.id}`}
            className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md block"
          >
            <div className="h-40 bg-gray-100 relative">
              {p.avatar_url ? (
                <Image src={p.avatar_url} alt="" fill className="object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl text-gray-400">
                  {(p.full_name || 'P')[0]}
                </div>
              )}
              {p.available_now && (
                <span className="absolute top-2 left-2 bg-green-600 text-white text-xs px-2 py-1 rounded-full">
                  Available Now
                </span>
              )}
            </div>
            <div className="p-4">
              <h3 className="font-semibold">{p.full_name}</h3>
              <p className="text-sm text-gray-600 mt-1">
                {p.city || 'Local'} {p.hourly_rate ? `· $${p.hourly_rate}/hr` : ''}
              </p>
              {p.years_experience && (
                <p className="text-xs text-gray-500 mt-1">{p.years_experience}+ years experience</p>
              )}
              {p.families_helped && (
                <p className="text-xs text-gray-500">Helped {p.families_helped} families</p>
              )}
              <div className="flex flex-wrap gap-1 mt-2">
                {(p.preferences || []).slice(0, 3).map((pref: string) => (
                  <span key={pref} className="text-xs bg-gray-100 px-2 py-0.5 rounded-full">
                    {pref}
                  </span>
                ))}
              </div>
            </div>
          </Link>
        ))}
      </div>

      {filtered.length === 0 && (
        <p className="text-center text-gray-500 py-12">No Pros match these filters.</p>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading search…</div>}>
      <SearchContent />
    </Suspense>
  )
}