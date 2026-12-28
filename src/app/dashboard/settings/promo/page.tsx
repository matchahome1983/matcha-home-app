'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
const TEXT: Record<string, string> = { ok: 'Code applied. Your Plus days have been added.', invalid: 'That code was not found.', expired: 'That code has expired.', used_up: 'That code has been fully used.', already: 'You have already used that code.' }
export default function PromoPage() {
  const [code, setCode] = useState(''); const [msg, setMsg] = useState('')
  async function go() { const { data, error } = await createClient().rpc('redeem_promo', { p_code: code }); setMsg(error ? error.message : TEXT[data as string] || 'Something went wrong.') }
  return (
    <div className="max-w-md mx-auto p-4 space-y-3">
      <h1 className="text-2xl font-semibold">Have a promo code?</h1>
      <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={24} className="w-full border border-line rounded-xl px-3 py-2 bg-surface uppercase" placeholder="Enter code" aria-label="Promo code" />
      <button onClick={go} disabled={code.length < 4} className="bg-matcha text-matcha-foreground rounded-full px-6 py-2.5 font-semibold disabled:opacity-40">Apply</button>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </div>
  )
}
