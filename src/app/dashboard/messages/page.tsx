'use client'

import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'

const QUICK = ['On my way', 'Running 10 min late', 'Arrived', 'All done!']
const seenKey = (id: string) => `seen:${id}`

function MessagesContent() {
  const supabase = createClient()
  const router = useRouter()
  const withUser = useSearchParams().get('with')
  const [me, setMe] = useState<any>(null)
  const [convos, setConvos] = useState<any[]>([])
  const [thread, setThread] = useState<any[]>([])
  const [other, setOther] = useState<any>(null)
  const [text, setText] = useState('')
  const [sending, setSending] = useState(false)
  const [err, setErr] = useState('')
  const bottom = useRef<HTMLDivElement>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }: any) => { if (!data.user) router.push('/login'); else setMe(data.user) })
  }, [])

  const loadConvos = useCallback(async () => {
    if (!me) return
    const { data } = await supabase.from('messages').select('sender_id, receiver_id, content, created_at')
      .or(`sender_id.eq.${me.id},receiver_id.eq.${me.id}`).order('created_at', { ascending: false }).limit(300)
    const seen = new Set<string>(); const list: any[] = []
    ;(data || []).forEach((m: any) => {
      const id = m.sender_id === me.id ? m.receiver_id : m.sender_id
      if (!seen.has(id)) { seen.add(id); list.push({ id, last: m.content, at: m.created_at, mine: m.sender_id === me.id }) }
    })
    const ids = list.map(c => c.id)
    const { data: ps } = ids.length ? await supabase.from('profiles').select('id, full_name, avatar_url').in('id', ids) : { data: [] as any[] }
    const by = Object.fromEntries((ps || []).map((p: any) => [p.id, p]))
    setConvos(list.map(c => ({ ...c, name: by[c.id]?.full_name || 'Member', avatar: by[c.id]?.avatar_url })))
  }, [me])
  useEffect(() => { loadConvos() }, [loadConvos])

  useEffect(() => {
    if (!me || !withUser) { setThread([]); setOther(null); return }
    let alive = true
    ;(async () => {
      const { data: p } = await supabase.from('profiles').select('id, full_name, avatar_url').eq('id', withUser).single()
      const { data } = await supabase.from('messages').select('*')
        .or(`and(sender_id.eq.${me.id},receiver_id.eq.${withUser}),and(sender_id.eq.${withUser},receiver_id.eq.${me.id})`).order('created_at')
      if (!alive) return
      setOther(p); setThread(data || [])
      try { localStorage.setItem(seenKey(withUser), String(Date.now())) } catch {}
    })()
    const ch = supabase.channel(`chat-${me.id}-${withUser}`).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (payload: any) => {
      const m = payload.new
      if ((m.sender_id === me.id && m.receiver_id === withUser) || (m.sender_id === withUser && m.receiver_id === me.id)) {
        setThread(prev => (prev.some(x => x.id === m.id) ? prev : [...prev, m]))
        try { localStorage.setItem(seenKey(withUser), String(Date.now())) } catch {}
      }
      loadConvos()
    }).subscribe()
    return () => { alive = false; supabase.removeChannel(ch) }
  }, [me, withUser])

  useEffect(() => { bottom.current?.scrollIntoView({ behavior: 'smooth' }) }, [thread.length])

  async function send(content: string) {
    const body = content.trim()
    if (!body || !me || !withUser) return
    setSending(true); setErr('')
    const { error } = await supabase.from('messages').insert({ sender_id: me.id, receiver_id: withUser, content: body })
    setSending(false)
    if (error) setErr(error.code === '42501' ? 'To message a Pro before booking, upgrade to Plus.' : 'Message not sent. Please try again.'); else setText('')
  }

  const unread = (c: any) => { if (c.mine) return false; try { return Date.parse(c.at) > Number(localStorage.getItem(seenKey(c.id)) || 0) } catch { return false } }

  return (
    <div className="flex h-[calc(100dvh-13rem)] md:h-[calc(100vh-10rem)] border border-line rounded-2xl bg-surface overflow-hidden">
      <div className={`${withUser ? 'hidden md:block' : 'block'} w-full md:w-80 md:border-r border-line overflow-y-auto`}>
        <h1 className="p-4 text-lg font-semibold border-b border-line">Messages</h1>
        {convos.length === 0 && <p className="p-6 text-sm text-muted">No conversations yet. Message a Pro from their profile or after booking.</p>}
        {convos.map(c => (
          <Link key={c.id} href={`/dashboard/messages?with=${c.id}`} className={`flex items-center gap-3 p-4 border-b border-[#f7f3ea] hover:bg-sage-soft ${withUser === c.id ? 'bg-sage-soft' : ''}`}>
            <span className="w-11 h-11 rounded-full bg-sage-soft text-matcha font-medium flex items-center justify-center overflow-hidden flex-shrink-0">
              {c.avatar ? <Image src={c.avatar} alt="" width={44} height={44} className="object-cover w-full h-full" /> : (c.name || '?')[0]}
            </span>
            <span className="min-w-0 flex-1">
              <span className={`block truncate ${unread(c) ? 'font-semibold' : 'font-medium'}`}>{c.name}</span>
              <span className={`block truncate text-sm ${unread(c) ? 'text-ink' : 'text-muted'}`}>{c.mine ? 'You: ' : ''}{c.last}</span>
            </span>
            {unread(c) && <span className="w-2.5 h-2.5 rounded-full bg-matcha" aria-label="Unread" />}
          </Link>
        ))}
      </div>

      <div className={`${withUser ? 'flex' : 'hidden md:flex'} flex-1 flex-col min-w-0`}>
        {!withUser ? (
          <div className="flex-1 flex items-center justify-center text-muted p-6 text-center">Choose a conversation to start messaging.</div>
        ) : (
          <>
            <div className="p-3 border-b border-line flex items-center gap-3">
              <Link href="/dashboard/messages" className="md:hidden px-2 py-1 text-matcha" aria-label="Back to conversations">←</Link>
              <span className="font-semibold truncate">{other?.full_name || 'Chat'}</span>
              {other?.id && <Link href={`/dashboard/pro/${other.id}`} className="ml-auto text-sm text-matcha hidden sm:block">View profile</Link>}
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {thread.length === 0 && <p className="text-sm text-muted text-center mt-8">Say hello to start the conversation.</p>}
              {thread.map(m => {
                const mine = m.sender_id === me?.id
                return (
                  <div key={m.id} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2 text-sm ${mine ? 'bg-matcha text-matcha-foreground' : 'bg-surface-subtle text-ink'}`}>
                      <p className="whitespace-pre-wrap break-words">{m.content}</p>
                      {m.booking_id && <Link href={`/dashboard/bookings/${m.booking_id}`} className={`block text-xs underline mt-1 ${mine ? 'text-white/80' : 'text-matcha'}`}>View booking</Link>}
                    </div>
                  </div>
                )
              })}
              <div ref={bottom} />
            </div>
            <div className="border-t border-line p-3 space-y-2">
              <div className="flex gap-2 overflow-x-auto">
                {QUICK.map(q => <button key={q} type="button" onClick={() => send(q)} className="flex-shrink-0 text-xs border border-line rounded-full px-3 py-1.5 text-ink hover:bg-sage-soft">{q}</button>)}
              </div>
              {err && <p role="alert" className="text-xs text-red-700">{err}</p>}
              <form onSubmit={e => { e.preventDefault(); send(text) }} className="flex gap-2">
                <input value={text} onChange={e => setText(e.target.value)} placeholder="Write a message" aria-label="Message" maxLength={2000}
                  className="flex-1 min-w-0 border border-line rounded-xl px-4 py-2.5 text-base" />
                <button disabled={sending || !text.trim()} className="bg-matcha text-matcha-foreground px-5 rounded-xl text-sm font-medium disabled:opacity-50">Send</button>
              </form>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default function MessagesPage() {
  return <Suspense fallback={<div className="skeleton h-96" />}><MessagesContent /></Suspense>
}
