'use client'

import { useEffect, useState, useRef, Suspense } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSearchParams, useRouter } from 'next/navigation'
import Link from 'next/link'

function MessagesContent() {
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
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }: any) => {
      if (!data.user) router.push('/login')
      else setUser(data.user)
    })
  }, [])

  useEffect(() => {
    if (!user) return
    const supabase = createClient()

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
          convos.push({ otherId, lastMessage: m.content, time: m.created_at })
        }
      })
      setConversations(convos)
    }
    loadConversations()
  }, [user])

  useEffect(() => {
    if (!user || !withUser) return
    const supabase = createClient()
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
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload: any) => {
        const m = payload.new
        if ((m.sender_id === user.id && m.receiver_id === withUser) || (m.sender_id === withUser && m.receiver_id === user.id)) {
          setMessages((prev) => [...prev, m])
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50)
        }
      })
      .subscribe()

    return () => { if (channel) supabase.removeChannel(channel) }
  }, [user, withUser])

  async function send() {
    if (!content.trim() || !user || !withUser) return
    setLoading(true)
    const supabase = createClient()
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
        {conversations.map((c) => (
          <Link key={c.otherId} href={`/dashboard/messages?with=${c.otherId}`} className={`block p-4 border-b hover:bg-gray-50 ${withUser === c.otherId ? 'bg-[#f0f7ed]' : ''}`}>
            <div className="font-medium">{c.otherId.slice(0, 8)}…</div>
            <div className="text-sm text-gray-500 truncate">{c.lastMessage}</div>
          </Link>
        ))}
      </div>
      <div className="flex-1 flex flex-col">
        {!withUser ? (
          <div className="flex-1 flex items-center justify-center text-gray-500">Select a conversation</div>
        ) : (
          <>
            <div className="p-4 border-b font-semibold">{otherProfile?.full_name || 'Chat'}</div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((m) => (
                <div key={m.id} className={`max-w-[80%] px-4 py-2 rounded-2xl ${m.sender_id === user?.id ? 'ml-auto bg-[#5c7d4e] text-white' : 'bg-gray-100'}`}>
                  {m.content}
                </div>
              ))}
              <div ref={bottomRef} />
            </div>
            <div className="border-t p-3">
              <div className="flex gap-2 overflow-x-auto mb-2">
                {quickReplies.map((text) => (
                  <button key={text} onClick={() => setContent(text)} className="text-xs bg-gray-100 border rounded-full px-3 py-1.5">{text}</button>
                ))}
              </div>
              <div className="flex gap-2">
                <input className="flex-1 border rounded-full px-4 py-2.5 text-sm" value={content} onChange={(e) => setContent(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send()} placeholder="Type a message…" />
                <button onClick={send} disabled={loading || !content.trim()} className="bg-[#5c7d4e] text-white px-5 rounded-full text-sm">Send</button>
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