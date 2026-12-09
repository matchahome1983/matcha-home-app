'use client'

import { useEffect, useState, useRef, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

function MessagesContent() {
  const supabase = createClient()
  const searchParams = useSearchParams()
  const router = useRouter()
  const withUser = searchParams.get('with')
  const [user, setUser] = useState<any>(null)
  const [messages, setMessages] = useState<any[]>([])
  const [conversations, setConversations] = useState<any[]>([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(false)
  const [otherProfile, setOtherProfile] = useState<any>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      if (!data.user) router.push('/login')
      else setUser(data.user)
    })
  }, [])

  useEffect(() => {
    if (!user) return

    async function loadConversations() {
      const { data } = await supabase
        .from('messages')
        .select('sender_id, receiver_id, content, created_at')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)
        .order('created_at', { ascending: false })

      const seen = new Set()
      const convos: any[] = []
      data?.forEach((m: any) => {
        const otherId = m.sender_id === user.id ? m.receiver_id : m.sender_id
        if (!seen.has(otherId)) {
          seen.add(otherId)
          convos.push({
            otherId,
            lastMessage: m.content,
            time: m.created_at
          })
        }
      })
      setConversations(convos)
    }

    loadConversations()
  }, [user])

  useEffect(() => {
    if (!user || !withUser) return

    let channel: any

    async function load() {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, avatar_url')
        .eq('id', withUser)
        .single()
      setOtherProfile(profile)

      const { data } = await supabase
        .from('messages')
        .select('*')
        .or(`and(sender_id.eq.${user.id},receiver_id.eq.${withUser}),and(sender_id.eq.${withUser},receiver_id.eq.${user.id})`)
        .order('created_at', { ascending: true })

      setMessages(data || [])
      setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 100)
    }

    load()

    channel = supabase
      .channel('messages-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const m = payload.new
          if (
            (m.sender_id === user.id && m.receiver_id === withUser) ||
            (m.sender_id === withUser && m.receiver_id === user.id)
          ) {
            setMessages((prev) => [...prev, m])
            setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
          }
        }
      )
      .subscribe()

    return () => {
      if (channel) supabase.removeChannel(channel)
    }
  }, [user, withUser])

  async function send() {
    if (!content.trim() || !user || !withUser) return
    setLoading(true)
    const { error } = await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: withUser,
      content: content.trim()
    })
    setLoading(false)
    if (error) alert(error.message)
    else setContent('')
  }

  const quickReplies = ['On my way', 'Running 10 min late', 'Need the gate code?', 'Arrived', 'All done!']

  return (
    <div className="flex h-[calc(100vh-8rem)] border rounded-2xl bg-white overflow-hidden">
      <div className="w-72 border-r hidden md:block overflow-y-auto">
        <div className="p-4 font-semibold border-b">Messages</div>
        {conversations.length === 0 && (
          <p className="p-4 text-sm text-gray-500">No conversations yet.</p>
        )}
        {conversations.map((c) => (
          <Link
            key={c.otherId}
            href={`/dashboard/messages?with=${c.otherId}`}
            className={`block p-4 border-b hover:bg-gray-50 ${withUser === c.otherId ? 'bg-[#f0f7ed]' : ''}`}
          >
            <div className="font-medium">{c.otherId.slice(0, 8)}…</div>
            <div className="text-sm text-gray-500 truncate">{c.lastMessage}</div>
          </Link>
        ))}
      </div>

      <div className="flex-1 flex flex-col">
        {!withUser ? (
          <div className="flex-1 flex items-center justify-center text-gray-500">
            Select a conversation
          </div>
        ) : (
          <>
            <div className="p-4 border-b font-semibold flex items-center gap-3">
              {otherProfile?.avatar_url && (
                <img src={otherProfile.avatar_url} className="w-8 h-8 rounded-full" alt="" />
              )}
              {otherProfile?.full_name || 'Chat'}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`max-w-[80%] px-4 py-2 rounded-2xl ${
                    m.sender_id === user?.id
                      ? 'ml-auto bg-[#5c7d4e] text-white'
                      : 'bg-gray-100'
                  }`}
                >
                  {m.content}
                  <div className="text-xs opacity-70 mt-1">
                    {new Date(m.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="border-t">
              <div className="flex gap-2 overflow-x-auto px-3 py-2 bg-gray-50">
                {quickReplies.map((text) => (
                  <button
                    key={text}
                    onClick={() => setContent(text)}
                    className="flex-shrink-0 text-xs bg-white border rounded-full px-3 py-1.5 whitespace-nowrap"
                  >
                    {text}
                  </button>
                ))}
              </div>
              <div className="p-3 flex gap-2">
                <input
                  className="flex-1 border rounded-full px-4 py-2.5 text-sm"
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && send()}
                  placeholder="Type a message…"
                  maxLength={1000}
                />
                <button
                  onClick={send}
                  disabled={loading || !content.trim()}
                  className="bg-[#5c7d4e] text-white px-5 rounded-full text-sm font-medium disabled:opacity-50"
                >
                  Send
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<div className="p-6">Loading messages…</div>}>
      <MessagesContent />
    </Suspense>
  )
}