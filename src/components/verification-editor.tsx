'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const KINDS: [string, string][] = [['id', 'ID verified'], ['background', 'Background checked'], ['livescan', 'LiveScan'], ['cpr', 'CPR certified'], ['references', 'References checked']]

// Admin only. Turning a badge on is a promise to families: only do it after you have actually checked.
export default function VerificationEditor({ proId }: { proId: string }) {
  const supabase = createClient()
  const [on, setOn] = useState<Set<string>>(new Set())
  const [msg, setMsg] = useState('')
  useEffect(() => { supabase.rpc('pro_verifications', { p_pro_ids: [proId] }).then(({ data }: any) => setOn(new Set((data || []).map((r: any) => r.kind)))) }, [proId])
  async function toggle(kind: string) {
    const next = !on.has(kind)
    const { data, error } = await supabase.rpc('admin_set_verification', { p_pro: proId, p_kind: kind, p_on: next, p_notes: null })
    if (error || data !== 'ok') { setMsg('Could not save. Are you signed in as an admin?'); return }
    setMsg(''); setOn(s => { const t = new Set(s); next ? t.add(kind) : t.delete(kind); return t })
  }
  return (
    <section className="mt-8 border-t border-line pt-6">
      <h2 className="font-semibold mb-1">Trust badges</h2>
      <p className="text-sm text-muted mb-3">These appear on this Pro’s cards and profile.</p>
      <div className="flex flex-wrap gap-2">
        {KINDS.map(([k, l]) => <button key={k} type="button" aria-pressed={on.has(k)} onClick={() => toggle(k)} className={`px-4 py-2 rounded-full text-sm font-semibold border ${on.has(k) ? 'bg-matcha text-matcha-foreground border-matcha' : 'bg-surface border-line'}`}>{on.has(k) ? '✓ ' : ''}{l}</button>)}
      </div>
      {msg && <p role="alert" className="text-sm text-red-700 mt-2">{msg}</p>}
    </section>
  )
}
