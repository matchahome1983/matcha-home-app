// src/app/dashboard/availability/page.tsx
'use client'

import { useEffect, useState } from 'react'
import { Clock, Plus, Trash2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

const days = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
]

export default function AvailabilityEditor() {
  const supabase = createClient()
  const [slots, setSlots] = useState<any[]>([])
  const [user, setUser] = useState<any>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
  }, [])

  useEffect(() => {
    if (!user) return
    supabase
      .from('availability')
      .select('*')
      .eq('pro_id', user.id)
      .then(({ data }) => setSlots(data || []))
  }, [user])

  async function addSlot(day: string, start: string, end: string) {
    if (!user) return
    await supabase.from('availability').insert({
      pro_id: user.id,
      day_of_week: day,
      start_time: start,
      end_time: end,
    })
    const { data } = await supabase
      .from('availability')
      .select('*')
      .eq('pro_id', user.id)
    setSlots(data || [])
  }

  async function remove(id: string) {
    await supabase.from('availability').delete().eq('id', id)
    setSlots(slots.filter((s) => s.id !== id))
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="font-serif text-2xl sm:text-3xl font-semibold">
          Set your availability
        </h1>
        <p className="text-sm text-muted mt-1">
          Add or remove weekly windows so families can book when you are free.
        </p>
      </div>

      <div className="space-y-3">
        {days.map((day) => {
          const daySlots = slots.filter((s) => s.day_of_week === day)
          return (
            <div
              key={day}
              className="bg-surface border border-line rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="space-y-1.5">
                <p className="font-semibold text-sm">{day}</p>
                {daySlots.length === 0 ? (
                  <p className="text-xs text-muted">No windows added</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {daySlots.map((s) => (
                      <span
                        key={s.id}
                        className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-sage-soft text-matcha text-xs font-semibold tabular-nums"
                      >
                        <Clock className="h-3 w-3" />
                        {s.start_time} – {s.end_time}
                        <button
                          type="button"
                          onClick={() => remove(s.id)}
                          aria-label={`Remove ${s.start_time} to ${s.end_time}`}
                          className="text-red-700 hover:text-red-900"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => addSlot(day, '09:00', '17:00')}
                className="self-start sm:self-center inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full border border-line bg-surface hover:bg-sage-soft hover:text-matcha text-xs font-semibold transition shrink-0"
              >
                <Plus className="h-3.5 w-3.5" />
                Add 9–5
              </button>
            </div>
          )
        })}
      </div>
    </div>
  )
}