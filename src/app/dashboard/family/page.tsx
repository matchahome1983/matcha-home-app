'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function FamilyPage() {
  const [members, setMembers] = useState<any[]>([])
  const [name, setName] = useState('')
  const [notes, setNotes] = useState('')
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()

    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      setUser(user)
      if (!user) {
        setLoading(false)
        return
      }

      const { data } = await supabase
        .from('family_members')
        .select('*')
        .eq('client_id', user.id)

      setMembers(data || [])
      setLoading(false)
    }
    load()
  }, [])

  async function add() {
    if (!name.trim() || !user) return
    const supabase = createClient()
    await supabase.from('family_members').insert({
      client_id: user.id,
      name,
      notes
    })
    setName('')
    setNotes('')

    const { data } = await supabase
      .from('family_members')
      .select('*')
      .eq('client_id', user.id)
    setMembers(data || [])
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Family profiles</h1>
      <div className="bg-white border rounded-2xl p-4 mb-6">
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          placeholder="Name"
          className="w-full border rounded-xl p-3 mb-2"
        />
        <textarea
          value={notes}
          onChange={e => setNotes(e.target.value)}
          placeholder="Age, allergies, routines…"
          className="w-full border rounded-xl p-3 mb-3"
          rows={3}
        />
        <button onClick={add} className="bg-[#5c7d4e] text-white px-4 py-2 rounded-xl">
          Add member
        </button>
      </div>
      {members.map(m => (
        <div key={m.id} className="border-b py-3">
          <p className="font-medium">{m.name}</p>
          <p className="text-sm text-gray-600">{m.notes}</p>
        </div>
      ))}
    </div>
  )
}