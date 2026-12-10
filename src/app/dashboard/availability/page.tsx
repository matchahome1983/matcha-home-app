'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

const days = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']

export default function AvailabilityEditor() {
  const [slots, setSlots] = useState<any[]>([])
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
        .from('availability')
        .select('*')
        .eq('pro_id', user.id)

      setSlots(data || [])
      setLoading(false)
    }
    load()
  }, [])

  async function addSlot(day: string, start: string, end: string) {
    if (!user) return
    const supabase = createClient()
    await supabase.from('availability').insert({
      pro_id: user.id,
      day_of_week: day,
      start_time: start,
      end_time: end
    })
    const { data } = await supabase.from('availability').select('*').eq('pro_id', user.id)
    setSlots(data || [])
  }

  async function remove(id: string) {
    const supabase = createClient()
    await supabase.from('availability').delete().eq('id', id)
    setSlots(slots.filter(s => s.id !== id))
  }

  if (loading) return <p className="p-6">Loading…</p>

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Set your availability</h1>
      {days.map(day => (
        <div key={day} className="mb-4 border-b pb-4">
          <p className="font-medium mb-2">{day}</p>
          {slots.filter(s => s.day_of_week === day).map(s => (
            <div key={s.id} className="flex justify-between text-sm mb-1">
              <span>{s.start_time} – {s.end_time}</span>
              <button onClick={() => remove(s.id)} className="text-red-500">Remove</button>
            </div>
          ))}
          <button
            onClick={() => addSlot(day, '09:00', '17:00')}
            className="text-sm text-[#5c7d4e]"
          >
            + Add 9–5
          </button>
        </div>
      ))}
    </div>
  )
}