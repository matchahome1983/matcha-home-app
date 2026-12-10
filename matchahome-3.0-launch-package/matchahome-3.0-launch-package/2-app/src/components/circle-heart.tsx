'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// One-tap add/remove for Your Circle. Works inside a clickable card.
export default function CircleHeart({
  proId, initial, onChange,
}: { proId: string; initial: boolean; onChange?: (added: boolean) => void }) {
  const [added, setAdded] = useState(initial)
  const [msg, setMsg] = useState('')

  async function set(next: boolean, announce: boolean) {
    setAdded(next) // instant feedback; undone below if it fails
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setAdded(!next); setMsg('Please log in'); return }
    const { error } = next
      ? await supabase.from('circle_members').insert({ client_id: user.id, pro_id: proId })
      : await supabase.from('circle_members').delete().eq('client_id', user.id).eq('pro_id', proId)
    if (error && !(next && error.code === '23505')) { setAdded(!next); setMsg('Could not update. Try again.'); return }
    onChange?.(next)
    if (announce) { setMsg(next ? 'Added to your Circle' : 'Removed'); setTimeout(() => setMsg(''), 4000) }
  }

  return (
    <span className="inline-flex items-center gap-2" onClick={e => { e.preventDefault(); e.stopPropagation() }}>
      {msg && (
        <span role="status" className="text-xs text-gray-600">
          {msg}
          {added && msg.startsWith('Added') && (
            <button type="button" onClick={() => { setMsg(''); set(false, false) }} className="ml-1 underline text-[#5c7d4e]">Undo</button>
          )}
        </span>
      )}
      <button
        type="button"
        aria-pressed={added}
        aria-label={added ? 'Remove from Your Circle' : 'Add to Your Circle'}
        onClick={() => set(!added, true)}
        className={`w-10 h-10 rounded-full border text-lg flex items-center justify-center ${
          added ? 'bg-[#f0f7ed] border-[#5c7d4e] text-[#5c7d4e]' : 'border-[#f0ebe3] text-gray-400'
        }`}
      >
        {added ? '♥' : '♡'}
      </button>
    </span>
  )
}
