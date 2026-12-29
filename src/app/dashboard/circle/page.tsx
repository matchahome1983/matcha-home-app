'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { usePlan } from '@/lib/use-plan'
import UpgradeGate from '@/components/upgrade-gate'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'

export default function CirclePage() {
  const plan = usePlan()
  if (!plan.loading && !plan.plus && plan.role !== 'admin') return <UpgradeGate title="Your Circle" why="Save the Pros your family trusts, see them first, and rebook in two taps." perks={['Heart any Pro to add them to your Circle','Search "In my Circle" to see only your people','Neighbors can see who you recommend']} />
  return <Inner />
}

function Inner() {
  const [members, setMembers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }

      const { data } = await supabase.from('circle_members').select('id, pro_id').eq('client_id', user.id)
      const ids = (data || []).map((m: any) => m.pro_id)
      const { data: pros } = ids.length ? await supabase.from('pro_public').select('id, full_name, city, hourly_rate, avatar_url, available_now, years_experience, families_helped').in('id', ids) : { data: [] as any[] }
      const byId: Record<string, any> = Object.fromEntries((pros || []).map((p: any) => [p.id, p]))
      setMembers((data || []).map((m: any) => ({ ...m, profiles: byId[m.pro_id] || null })).filter((m: any) => m.profiles))
      setLoading(false)
    }
    load()
  }, [router])

  if (loading) return <div className="p-8 text-center text-muted">Loading your Circle…</div>

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Your Circle</h1>

      {members.length === 0 ? (
        <div className="bg-surface border border-line rounded-2xl p-12 text-center">
          <p className="text-muted mb-4">Your Circle is empty.</p>
          <Link href="/dashboard/search" className="text-matcha font-medium hover:underline">
            Find Pros to add
          </Link>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 gap-5">
          {members.map(m => {
            const p = m.profiles
            return (
              <div key={m.id} className="bg-surface border border-line rounded-2xl p-5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full bg-surface-subtle overflow-hidden relative">
                    {p.avatar_url ? (
                      <Image src={p.avatar_url} alt="" fill className="object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl text-muted">
                        {(p.full_name || 'P')[0]}
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold">{p.full_name}</p>
                    <p className="text-sm text-muted">{p.city || 'Local'}</p>
                    {p.hourly_rate && <p className="text-sm">${p.hourly_rate}/hr</p>}
                    {p.years_experience && (
                      <p className="text-xs text-muted">{p.years_experience}+ years</p>
                    )}
                  </div>
                </div>
                <div className="mt-4 flex gap-3">
                  <Link
                    href={`/dashboard/pro/${p.id}`}
                    className="flex-1 text-center bg-matcha text-matcha-foreground py-2.5 rounded-xl text-sm font-medium"
                  >
                    Book again
                  </Link>
                  <Link
                    href={`/dashboard/messages?with=${p.id}`}
                    className="flex-1 text-center border border-line py-2.5 rounded-xl text-sm font-medium"
                  >
                    Message
                  </Link>
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}