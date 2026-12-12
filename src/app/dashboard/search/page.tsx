'use client'

import { Suspense, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

function SearchContent() {
  const [pros, setPros] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const searchParams = useSearchParams()

  const service = searchParams.get('service') || ''
  const location = searchParams.get('location') || ''
  const now = searchParams.get('now') || ''
  const q = searchParams.get('q') || ''
  const servicesParam = searchParams.get('services') || ''
  const bundleServices = servicesParam ? servicesParam.split(',').map(s => s.trim()).filter(Boolean) : []

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      setLoading(true)

      let query = supabase
        .from('profiles')
        .select('id, full_name, city, hourly_rate, avatar_url, available_now, bio')
        .eq('role', 'pro')

      if (now === '1') {
        query = query.eq('available_now', true)
      }

      if (location) {
        query = query.ilike('city', `%${location}%`)
      }

      if (q) {
        query = query.or(`bio.ilike.%${q}%,full_name.ilike.%${q}%`)
      }

      const { data: profileData } = await query.order('available_now', { ascending: false })

      let filtered = profileData || []

      // Bundle matching: Pros who have ALL selected services
      if (bundleServices.length > 0) {
        const { data: proServices } = await supabase
          .from('pro_services')
          .select('pro_id, service_name')
          .in('service_name', bundleServices)

        const proServiceMap: Record<string, Set<string>> = {}
        proServices?.forEach((row: any) => {
          if (!proServiceMap[row.pro_id]) proServiceMap[row.pro_id] = new Set()
          proServiceMap[row.pro_id].add(row.service_name)
        })

        filtered = filtered.filter(pro => {
          const has = proServiceMap[pro.id]
          if (!has) return false
          return bundleServices.every(s => has.has(s))
        })
      }

      // Single service filter
      else if (service) {
        const { data: proServices } = await supabase
          .from('pro_services')
          .select('pro_id')
          .eq('service_name', service)

        const ids = new Set(proServices?.map((r: any) => r.pro_id) || [])
        filtered = filtered.filter(pro => ids.has(pro.id))
      }

      setPros(filtered)
      setLoading(false)
    }

    load()
  }, [service, location, now, q, servicesParam])

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Pros…</div>

  const title = bundleServices.length
    ? `Pros for: ${bundleServices.join(', ')}`
    : service
    ? `${service} Pros`
    : 'Find Pros'

  return (
    <div className="max-w-6xl mx-auto px-4">
      <h1 className="text-2xl font-semibold mb-2">{title}</h1>
      {bundleServices.length > 0 && (
        <p className="text-sm text-gray-500 mb-6">
          Showing Pros who offer all selected services
        </p>
      )}

      {pros.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p>No Pros found for this search.</p>
          <Link href="/dashboard/bundles" className="text-[#5c7d4e] text-sm mt-2 inline-block hover:underline">
            Try a different bundle
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {pros.map(p => (
            <Link
              key={p.id}
              href={`/dashboard/pro/${p.id}`}
              className="bg-white rounded-xl border border-gray-200 overflow-hidden hover:shadow-md transition block"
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
                {p.bio && (
                  <p className="text-xs text-gray-500 mt-2 line-clamp-2">{p.bio}</p>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading…</div>}>
      <SearchContent />
    </Suspense>
  )
}