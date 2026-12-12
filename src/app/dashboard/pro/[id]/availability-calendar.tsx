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
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [selectedDate, setSelectedDate] = useState('')
  const [loading, setLoading] = useState(false)
  const supabase = createClient()
  const router = useRouter()

  const grouped: Record<string, boolean> = {}
  dayOrder.forEach(d => { grouped[d] = false })
  availability.forEach(slot => {
    if (grouped.hasOwnProperty(slot.day_of_week)) grouped[slot.day_of_week] = true
  })

  const timeBlocks = ['9:00 AM', '12:00 PM', '3:00 PM', '6:00 PM']

  function getDaysInMonth(date: Date) {
    const year = date.getFullYear()
    const month = date.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const days: (Date | null)[] = []
    const startOffset = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1
    for (let i = 0; i < startOffset; i++) days.push(null)
    for (let d = 1; d <= lastDay.getDate(); d++) {
      days.push(new Date(year, month, d))
    }
    return days
  }

  const days = getDaysInMonth(currentMonth)
  const monthName = currentMonth.toLocaleString('default', { month: 'long', year: 'numeric' })

  function prevMonth() {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1))
  }
  function nextMonth() {
    setCurrentMonth(new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1))
  }

  function selectDay(date: Date) {
    const iso = date.toISOString().split('T')[0]
    setSelectedDate(iso)
  }

  async function book(time: string) {
    if (!selectedDate) return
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
      notes: `Booked ${selectedDate} at ${time}`,
    })
    setLoading(false)
    if (error) {
      alert(error.message)
      return
    }
    router.push('/dashboard/bookings')
  }

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3] mb-6">
      <h2 className="font-semibold text-lg mb-4">Availability</h2>

      {/* Month calendar */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-3">
          <button onClick={prevMonth} className="p-2 hover:bg-gray-100 rounded-lg">‹</button>
          <span className="font-medium">{monthName}</span>
          <button onClick={nextMonth} className="p-2 hover:bg-gray-100 rounded-lg">›</button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1">
          {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(d => <div key={d}>{d}</div>)}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {days.map((day, i) => {
            if (!day) return <div key={i} />
            const iso = day.toISOString().split('T')[0]
            const isSelected = selectedDate === iso
            const dayName = day.toLocaleString('default', { weekday: 'long' })
            const hasAvail = grouped[dayName]
            return (
              <button
                key={i}
                onClick={() => selectDay(day)}
                className={`aspect-square rounded-lg text-sm flex items-center justify-center
                  ${isSelected ? 'bg-[#5c7d4e] text-white' : hasAvail ? 'bg-[#f0f7ed] hover:bg-[#e0ead8]' : 'text-gray-300 hover:bg-gray-50'}`}
              >
                {day.getDate()}
              </button>
            )
          })}
        </div>
      </div>

      {/* Weekly strip (kept below) */}
      <div className="flex justify-between text-center text-sm mb-6 border-t pt-4">
        {dayOrder.map(day => (
          <div key={day} className="flex-1">
            <div className="text-gray-400 text-xs mb-1">{shortDays[day]}</div>
            <div className={grouped[day] ? 'text-green-600 font-medium' : 'text-gray-300'}>
              {grouped[day] ? 'Open' : '—'}
            </div>
          </div>
        ))}
      </div>

      {selectedDate && (
        <div>
          <p className="text-sm font-medium mb-3">Times on {selectedDate}</p>
          <div className="flex flex-wrap gap-2">
            {timeBlocks.map(time => (
              <button
                key={time}
                onClick={() => book(time)}
                disabled={loading}
                className="px-4 py-2 border border-[#5c7d4e] text-[#5c7d4e] rounded-full text-sm font-medium hover:bg-[#f0f7ed] disabled:opacity-50"
              >
                {time}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}