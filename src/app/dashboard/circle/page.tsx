import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import CircleHeart from '@/components/circle-heart'
import { isHidden } from '@/lib/plans'
import { Busy, dayLabel, formatTimeMs, nextOpening, ymdInTz } from '@/lib/scheduling'

export default async function CirclePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  // The Add to Circle button saves to circle_members; older saves may be in circle. Show both.
  const { data: members } = await supabase.from('circle_members').select('pro_id').eq('client_id', user.id)
  const { data: legacy } = await supabase.from('circle').select('pro_id').eq('client_id', user.id)
  const ids = [...new Set([...(members || []), ...(legacy || [])].map((r: any) => r.pro_id).filter(Boolean))]

  const { data: profiles } = ids.length
    ? await supabase.from('profiles').select('*').in('id', ids)
    : { data: [] as any[] }
  const pros = (profiles || []).filter((p: any) => !isHidden(p))

  // Next opening for each Pro, so "Book again" shows when they are free.
  const nowMs = Date.now()
  const { data: av } = pros.length
    ? await supabase.from('availability').select('pro_id, day_of_week, start_time, end_time').in('pro_id', pros.map((p: any) => p.id))
    : { data: [] as any[] }
  const { data: busyRows } = pros.length
    ? await supabase.rpc('get_busy_times_for_pros', {
        p_pro_ids: pros.map((p: any) => p.id),
        p_from: new Date(nowMs - 86400000).toISOString(),
        p_to: new Date(nowMs + 16 * 86400000).toISOString(),
      })
    : { data: [] as any[] }
  const nextFor = (id: string) =>
    nextOpening(
      (av || []).filter((r: any) => r.pro_id === id),
      (busyRows || []).filter((r: any) => r.pro_id === id).map((r: any): Busy => ({ start: r.start_time, end: r.end_time })),
      nowMs,
    )
  const today = ymdInTz(nowMs)

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold text-[#2c2c2c]">Your Circle</h1>
        <p className="text-gray-500 mt-1">Pros you’ve saved. Book them again in a couple of taps.</p>
      </div>

      {pros.length > 0 ? (
        <div className="space-y-4">
          {pros.map((pro: any) => {
            const n = nextFor(pro.id)
            return (
              <div key={pro.id} className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] flex items-center gap-4">
                <Link href={`/dashboard/pro/${pro.id}`} className="flex items-center gap-4 flex-1 min-w-0">
                  <div className="w-14 h-14 rounded-full bg-[#f0f7ed] flex items-center justify-center text-lg font-medium text-[#5c7d4e] flex-shrink-0 overflow-hidden">
                    {pro.avatar_url ? <img src={pro.avatar_url} alt={pro.full_name} className="w-full h-full object-cover" /> : pro.full_name?.[0] || 'P'}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-[#2c2c2c] truncate">{pro.full_name}</h3>
                    <p className="text-sm text-gray-500">{pro.city || 'Location not set'}{pro.hourly_rate ? ` · $${pro.hourly_rate}/hr` : ''}</p>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      {pro.available_now && <span className="bg-green-100 text-green-800 text-xs px-2.5 py-0.5 rounded-full">Available now</span>}
                      {n && <span className="bg-[#f0f7ed] text-[#5c7d4e] text-xs px-2.5 py-0.5 rounded-full">Next: {dayLabel(n.ymd, today)} {formatTimeMs(n.ms)}</span>}
                    </div>
                  </div>
                </Link>
                <div className="flex flex-col items-end gap-2">
                  <Link href={`/dashboard/pro/${pro.id}`} className="bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap">Book again</Link>
                  <CircleHeart proId={pro.id} initial />
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="text-center py-16 bg-white rounded-2xl border border-[#f0ebe3]">
          <p className="text-gray-500">Your Circle is empty.</p>
          <p className="text-sm text-gray-400 mt-1">Tap the heart on any Pro to save them here.</p>
          <Link href="/dashboard/search" className="inline-block mt-4 text-sm text-[#5c7d4e] hover:underline">Find Pros</Link>
        </div>
      )}
    </div>
  )
}
