'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const shortDays: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu',
  Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun',
}

export default function AvailabilityCalendar({
  proId,
  availability = [],
}: {
  proId: string
  availability: { day_of_week: string; start_time: string; end_time?: string }[]
}) {
  const [selectedDate, setSelectedDate] = useState('')
  const [customTime, setCustomTime] = useState('')
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const grouped: Record<string, any[]> = {}
  dayOrder.forEach(d => { grouped[d] = [] })
  availability.forEach(slot => {
    if (grouped[slot.day_of_week]) grouped[slot.day_of_week].push(slot)
  })

  const blocks = ['9:00 AM', '12:00 PM', '3:00 PM', '6:00 PM']

  async function book(time: string) {
    if (!selectedDate || !time) return
    setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      router.push('/login')
      return
    }

    const start = new Date(`${selectedDate} ${time}`)
    const { error } = await supabase.from('bookings').insert({
      client_id: user.id,
      pro_id: proId,
      status: 'pending',
      start_time: start.toISOString(),
      notes: `Booked for ${selectedDate} at ${time}`,
    })

    setLoading(false)
    if (error) {
      alert(error.message)
      return
    }
    router.push('/dashboard/bookings')
  }

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
      <h2 className="font-semibold mb-4">Availability</h2>

      {/* Weekly overview */}
      <div className="grid grid-cols-7 gap-2 text-center text-xs mb-6">
        {dayOrder.map(day => (
          <div key={day}>
            <div className="font-medium text-gray-500 mb-1">{shortDays[day]}</div>
            {grouped[day].length > 0 ? (
              <div className="text-green-600 font-medium">Available</div>
            ) : (
              <div className="text-gray-400">Unavailable</div>
            )}
          </div>
        ))}
      </div>

      {/* Date picker */}
      <label className="block text-sm text-gray-600 mb-2">Choose a date</label>
      <input
        type="date"
        value={selectedDate}
        onChange={e => setSelectedDate(e.target.value)}
        className="border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm w-full mb-5"
      />

      {selectedDate && (
        <div>
          <p className="text-sm font-medium mb-3">Select a time</p>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-5">
            {blocks.map(time => (
              <button
                key={time}
                onClick={() => book(time)}
                disabled={loading}
                className="border border-[#f0ebe3] rounded-xl py-3 text-sm hover:bg-[#f0f7ed] disabled:opacity-50"
              >
                {time}
              </button>
            ))}
          </div>

          <p className="text-sm text-gray-500 mb-2">Or choose a custom time</p>
          <div className="flex gap-2">
            <input
              type="time"
              value={customTime}
              onChange={e => setCustomTime(e.target.value)}
              className="flex-1 border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm"
            />
            <button
              onClick={() => book(customTime)}
              disabled={loading || !customTime}
              className="bg-[#5c7d4e] text-white px-5 rounded-xl text-sm font-medium disabled:opacity-50"
            >
              Book
            </button>
          </div>
        </div>
      )}
    </div>
  )
}