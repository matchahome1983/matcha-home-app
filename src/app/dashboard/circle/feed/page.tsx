'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function CircleFeed() {
  const supabase = createClient()
  const [recent, setRecent] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('bookings')
        .select('created_at, pro_id')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(15)

      const ids = [...new Set((data || []).map((r: any) => r.pro_id).filter(Boolean))]
      const { data: pros } = ids.length ? await supabase.from('pro_public').select('id, full_name, city').in('id', ids) : { data: [] as any[] }
      const by = Object.fromEntries((pros || []).map((p: any) => [p.id, p]))
      setRecent((data || []).map((r: any) => ({ ...r, profiles: by[r.pro_id] })).filter((r: any) => r.profiles))
      setLoading(false)
    }
    load()
  }, [])

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Pros near you booked recently</h1>
      {recent.length === 0 && <p className="text-muted">No recent activity yet.</p>}
      {recent.map((b, i) => (
        <div key={i} className="border-b py-4 flex justify-between items-center">
          <div>
            <p className="font-medium">{b.profiles?.full_name}</p>
            <p className="text-sm text-muted">{b.profiles?.city} · completed a job</p>
          </div>
          <Link href={`/dashboard/pro/${b.profiles?.id}`} className="text-sm text-matcha">
            View
          </Link>
        </div>
      ))}
    </div>
  )
}