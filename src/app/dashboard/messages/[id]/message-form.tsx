'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function MessageForm({
  receiverId,
  onSent,
}: {
  receiverId: string
  onSent?: (msg: any) => void
}) {
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [err, setErr] = useState('')
  const supabase = createClient()

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    setLoading(true)

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: receiverId,
      content: content.trim(),
    }).select().single()
    setErr(error ? (error.code === '42501' ? 'To message a Pro before booking, upgrade to Plus.' : error.code === 'P0001' ? error.message : 'Message not sent. Please try again.') : '')

    if (!error && data) {
      setContent('')
      onSent?.(data)
    }
    setLoading(false)
  }

  return (
    <form onSubmit={handleSend} className="flex flex-wrap gap-2 mt-4">
      {err && <p role="alert" className="basis-full text-xs text-red-700">{err}</p>}
      <input
        type="text" maxLength={2000} aria-label="Message"
        value={content}
        onChange={e => setContent(e.target.value)}
        placeholder="Type a message..."
        className="flex-1 border border-line rounded-xl px-4 py-2.5 text-sm"
      />
      <button
        type="submit"
        disabled={loading || !content.trim()}
        className="bg-matcha text-matcha-foreground px-5 py-2.5 rounded-xl text-sm font-medium disabled:opacity-50"
      >
        Send
      </button>
    </form>
  )
}