'use client'

import { useState } from 'react'
import { Heart } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function CircleHeart({
  proId,
  initial,
  onChange,
}: {
  proId: string
  initial: boolean
  onChange?: (added: boolean) => void
}) {
  const [added, setAdded] = useState(initial)
  const [msg, setMsg] = useState('')

  async function set(next: boolean, announce: boolean) {
    setAdded(next)
    const supabase = createClient()
    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      setAdded(!next)
      setMsg('Please log in')
      return
    }

    const { error } = next
      ? await supabase
          .from('circle_members')
          .insert({ client_id: user.id, pro_id: proId })
      : await supabase
          .from('circle_members')
          .delete()
          .eq('client_id', user.id)
          .eq('pro_id', proId)

    if (error && !(next && error.code === '23505')) {
      setAdded(!next)
      setMsg('Could not update. Try again.')
      return
    }

    onChange?.(next)
    if (announce) {
      setMsg(next ? 'Added to Circle' : 'Removed')
      setTimeout(() => setMsg(''), 4000)
    }
  }

  return (
    <span
      className="inline-flex items-center gap-2"
      onClick={(e) => {
        e.preventDefault()
        e.stopPropagation()
      }}
    >
      {msg && (
        <span
          role="status"
          className="text-xs font-medium bg-surface border border-line text-ink px-2.5 py-1 rounded-full shadow-2xs"
        >
          {msg}
          {added && msg.startsWith('Added') && (
            <button
              type="button"
              onClick={() => {
                setMsg('')
                set(false, false)
              }}
              className="ml-1.5 underline font-semibold text-matcha"
            >
              Undo
            </button>
          )}
        </span>
      )}

      <button
        type="button"
        aria-pressed={added}
        aria-label={added ? 'Remove from Your Circle' : 'Add to Your Circle'}
        onClick={() => set(!added, true)}
        className={`h-10 w-10 rounded-full border flex items-center justify-center transition active:scale-95 ${
          added
            ? 'bg-sage-soft border-matcha/35 text-matcha'
            : 'bg-surface border-line text-muted hover:text-ink hover:bg-surface-subtle'
        }`}
      >
        <Heart className={`h-4 w-4 ${added ? 'fill-current' : ''}`} />
      </button>
    </span>
  )
}