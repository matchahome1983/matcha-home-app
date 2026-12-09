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

    const channel = supabase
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
      supabase.removeChannel(channel)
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

  return (
    <div className="flex h-[calc(100vh-8rem)] border rounded-2xl bg-white overflow-hidden">
      {/* Conversation list */}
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
            <div className="font-medium">{c.name}</div>
            <div className="text-sm text-gray-500 truncate">{c.lastMessage}</div>
          </Link>
        ))}
      </div>

      {/* Chat */}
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
            <div className="border-t p-3 flex gap-2">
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
          </>
        )}
      </div>
    </div>
  )
}