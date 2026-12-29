'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// For Pros: how reliable this family has been, so they can accept with confidence.
export default function ClientTrust({ clientId }: { clientId: string }) {
  const [d, setD] = useState<any | null>(null)
  useEffect(() => { createClient().rpc('client_reliability', { p_client: clientId }).then(({ data }: any) => setD(data?.[0] ?? null)) }, [clientId])
  if (!d) return null
  return (
    <p className="text-xs text-muted">
      {d.completed > 0 ? `${d.completed} finished visit${d.completed > 1 ? 's' : ''} on Matcha Home` : 'New to Matcha Home'}
      {d.no_shows > 0 ? <span className="text-red-700 font-medium"> · {d.no_shows} no-show{d.no_shows > 1 ? 's' : ''}</span> : d.completed > 0 ? ' · no no-shows' : ''}
      {d.member_months >= 1 ? ` · member ${d.member_months} mo` : ''}
    </p>
  )
}
