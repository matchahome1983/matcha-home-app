'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function AvailabilityEditorPage() {
  const [slots, setSlots] = useState<Record<string, { start: string; end: string }>>({})
  const [availableNow, setAvailableNow] = useState(false)
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data: profile } = await supabase.from('profiles').select('available_now').eq('id', user.id).single()
      setAvailableNow(!!profile?.available_now)
      const { data } = await supabase.from('availability').select('day_of_week, start_time, end_time').eq('pro_id', user.id)
      const initial: any = {}
      data?.forEach(row => {
        initial[row.day_of_week] = { start: row.start_time.slice(0,5), end: row.end_time.slice(0,5) }
      })
      setSlots(initial)
    }
    load()
  }, [])

  async function save() {
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return
    await supabase.from('profiles').update({ available_now: availableNow }).eq('id', user.id)
    await supabase.from('availability').delete().eq('pro_id', user.id)
    const rows = Object.entries(slots).filter(([_, t]) => t.start && t.end).map(([day, t]) => ({
      pro_id: user.id,
      day_of_week: day,
      start_time: t.start + ':00',
      end_time: t.end + ':00',
    }))
    if (rows.length) await supabase.from('availability').insert(rows)
    setLoading(false)
    router.push('/dashboard')
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold text-[#2c2c2c] mb-2">Your availability</h1>
      <p className="text-gray-500 text-sm mb-8">Set the days and times families can book you.</p>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
        <label className="flex items-center justify-between">
          <div>
            <span className="font-medium">Available Now</span>
            <p className="text-xs text-gray-500">Let families book you immediately</p>
          </div>
          <input type="checkbox" checked={availableNow} onChange={e => setAvailableNow(e.target.checked)} className="w-5 h-5 accent-[#5c7d4e]" />
        </label>
      </div>

      <div className="space-y-3">
        {days.map(day => (
          <div key={day} className="bg-white rounded-2xl p-4 shadow-sm border border-[#f0ebe3]">
            <label className="flex items-center gap-3">
              <input type="checkbox" checked={!!slots[day]} onChange={e => {
                if (e.target.checked) setSlots(s => ({ ...s, [day]: { start: '09:00', end: '17:00' } }))
                else setSlots(s => { const n = { ...s }; delete n[day]; return n })
              }} className="accent-[#5c7d4e]" />
              <span className="font-medium">{day}</span>
            </label>
            {slots[day] && (
              <div className="flex items-center gap-2 mt-3 ml-7">
                <input type="time" value={slots[day].start} onChange={e => setSlots(s => ({ ...s, [day]: { ...s[day], start: e.target.value } }))} className="border border-[#f0ebe3] rounded-lg px-3 py-1.5 text-sm" />
                <span className="text-gray-400">to</span>
                <input type="time" value={slots[day].end} onChange={e => setSlots(s => ({ ...s, [day]: { ...s[day], end: e.target.value } }))} className="border border-[#f0ebe3] rounded-lg px-3 py-1.5 text-sm" />
              </div>
            )}
          </div>
        ))}
      </div>

      <button onClick={save} disabled={loading} className="w-full mt-8 bg-[#5c7d4e] text-white py-3.5 rounded-2xl font-medium disabled:opacity-50">
        {loading ? 'Saving…' : 'Save availability'}
      </button>
    </div>
  )
}