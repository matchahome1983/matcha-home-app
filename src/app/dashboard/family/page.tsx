'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function FamilyPage() {
  const supabase = createClient()
  const [members, setMembers] = useState<any[]>([])
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  useEffect(() => {
    if (!user) return
    supabase.from('family_members').select('*').eq('client_id', user.id).then(({ data }) => setMembers(data || []))
  }, [user])

  async function add() {
    if (!name.trim()) return
    await supabase.from('family_members').insert({ client_id: user.id, name, notes })
    setName('')
    setNotes('')
    const { data } = await supabase.from('family_members').select('*').eq('client_id', user.id)
    setMembers(data || [])
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Family profiles</h1>
      <div className="bg-surface border rounded-2xl p-4 mb-6">
        <input value={name} onChange={e => setName(e.target.value)} placeholder="Name" className="w-full border rounded-xl p-3 mb-2" />
        <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Age, allergies, routines…" className="w-full border rounded-xl p-3 mb-3" rows={3} />
        <button onClick={add} className="bg-matcha text-matcha-foreground px-4 py-2 rounded-xl">Add member</button>
      </div>
      {members.map(m => (
        <div key={m.id} className="border-b py-3">
          <p className="font-medium">{m.name}</p>
          <p className="text-sm text-muted">{m.notes}</p>
        </div>
      ))}
    </div>
  )
}