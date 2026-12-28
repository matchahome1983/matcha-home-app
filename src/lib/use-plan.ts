'use client'

// The signed-in person's plan, for showing or locking features. The database enforces the same rules.
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { hasPlus } from '@/lib/plans'

type PlanState = { loading: boolean; plus: boolean; role: string | null; userId: string | null }
let cache: PlanState | null = null

export function usePlan(): PlanState {
  const [s, setS] = useState<PlanState>(cache || { loading: true, plus: false, role: null, userId: null })
  useEffect(() => {
    if (cache) return
    const sb = createClient()
    ;(async () => {
      const { data: { user } } = await sb.auth.getUser()
      if (!user) { setS({ loading: false, plus: false, role: null, userId: null }); return }
      const { data: p } = await sb.from('profiles').select('plan, trial_ends_at, role').eq('id', user.id).single()
      cache = { loading: false, plus: hasPlus(p), role: p?.role ?? null, userId: user.id }
      setS(cache)
    })()
  }, [])
  return s
}
export function resetPlanCache() { cache = null }
