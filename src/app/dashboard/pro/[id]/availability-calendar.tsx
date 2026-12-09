'use client'

import { useState, useMemo, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

const dayOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const shortDays: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu',
  Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun',
}

interface Slot {
  day_of_week: string
  start_time: string
  end_time?: string
}

export default function AvailabilityCalendar({
  proId,
  availability = [],
  availableNow = false,
  isPlus = false,
}: {
  proId: string
  availability: Slot[]
  availableNow?: boolean
  isPlus?: boolean
}) {
  const [selectedDate, setSelectedDate] = useState('')
  const [customTime, setCustomTime] = useState('')
  const [notes, setNotes] = useState('')
  const [familyNotes, setFamilyNotes] = useState('')
  const [recurring, setRecurring] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState('')
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    const saved = localStorage.getItem('family_notes')
    if (saved) setFamilyNotes(saved)
  }, [])

  useEffect(() => {
    if (familyNotes) localStorage.setItem('family_notes', familyNotes)
  }, [familyNotes])

  const grouped = useMemo(() => {
    const g: Record<string, Slot[]> = {}
    dayOrder.forEach((d) => { g[d] = [] })
    availability.forEach((slot) => {
      if (g[slot.day_of_week]) g[slot.day_of_week].push(slot)
    })
    return g
  }, [availability])

  const hasAvailability = availability.length > 0
  const quickBlocks = ['9:00 AM', '12:00 PM', '3:00 PM', '6:00 PM']

  function isDateAvailable(dateStr: string) {
    if (!dateStr || !hasAvailability) return true
    const date = new Date(dateStr + 'T12:00:00')
    const dayIndex = date.getDay()
    const dayName = dayOrder[dayIndex === 0 ? 6 : dayIndex - 1]
    return grouped[dayName]?.length > 0
  }

  async function book(time: string, instant = false) {
    if (!selectedDate && time !== 'now') {
      setMessage('Please select a date')
      return
    }

    setLoading(true)
    setMessage('')

    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setMessage('Please log in to book')
      setLoading(false)
      return
    }

    let start: Date
    if (time === 'now') {
      start = new Date()
    } else {
      const dateTimeStr = `${selectedDate} ${time}`
      start = new Date(dateTimeStr)
      if (isNaN(start.getTime())) {
        setMessage('Invalid date/time')
        setLoading(false)
        return
      }
    }

    const { data, error } = await supabase
      .from('bookings')
      .insert({
        client_id: user.id,
        pro_id: proId,
        status: instant ? 'confirmed' : 'pending',
        start_time: start.toISOString(),
        notes: notes.trim() || null,
        family_notes: familyNotes.trim() || null,
        recurring,
      })
      .select()
      .single()

    if (error) {
      setMessage('Could not book: ' + error.message)
      setLoading(false)
      return
    }

    await supabase.from('messages').insert({
      sender_id: user.id,
      receiver_id: proId,
      booking_id: data.id,
      content: instant
        ? 'Instant booking confirmed!'
        : `New booking request${recurring ? ' (recurring)' : ''}. Please confirm or decline.`,
    })

    setLoading(false)
    setMessage(instant ? 'Booked! Opening messages…' : 'Request sent! Opening messages…')
    setTimeout(() => router.push(`/dashboard/messages?with=${proId}`), 900)
  }

  function getNextAvailableLabel() {
    if (!hasAvailability) return null
    const today = new Date().getDay()
    const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
    for (let i = 0; i < 7; i++) {
      const d = dayNames[(today + i) % 7]
      if (grouped[d]?.length) {
        return `${shortDays[d]} ${grouped[d][0].start_time.slice(0, 5)}`
      }
    }
    return null
  }

  const nextLabel = getNextAvailableLabel()

  return (
    <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
      <h2 className="font-semibold mb-4">Availability</h2>

      {availableNow && (
        <div className="bg-[#f0fdf4] border border-green-200 rounded-xl p-4 mb-4">
          <p className="font-medium text-green-800">Available now</p>
          <p className="text-sm text-green-700">Estimated arrival 30–45 min</p>
          {isPlus && (
            <button
              onClick={() => book('now', true)}
              disabled={loading}
              className="mt-3 bg-[#5c7d4e] text-white px-4 py-2 rounded-xl text-sm font-medium disabled:opacity-50"
            >
              Book now — arrives in ~30–45 min
            </button>
          )}
        </div>
      )}

      {!hasAvailability ? (
        <p className="text-sm text-gray-500">No availability set yet.</p>
      ) : (
        <div className="grid grid-cols-7 gap-1 mb-5 text-center text-xs">
          {dayOrder.map((day) => (
            <div key={day}>
              <div className="font-medium text-gray-500 mb-1">{shortDays[day]}</div>
              {grouped[day].length > 0 ? (
                <div className="bg-[#f0f7ed] text-[#5c7d4e] rounded-lg py-2">
                  {grouped[day][0].start_time.slice(0, 5)}
                </div>
              ) : (
                <div className="text-gray-300 py-2">—</div>
              )}
            </div>
          ))}
        </div>
      )}

      {nextLabel && <p className="text-sm text-gray-600 mb-4">Next available: {nextLabel}</p>}

      <label className="block text-sm font-medium mb-1">Choose a date</label>
      <input
        type="date"
        value={selectedDate}
        onChange={(e) => {
          const val = e.target.value
          if (isDateAvailable(val)) {
            setSelectedDate(val)
            setMessage('')
          } else {
            setMessage('This Pro is not available on that day')
          }
        }}
        min={new Date().toISOString().split('T')[0]}
        className="border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm w-full mb-4"
      />

      {selectedDate && isDateAvailable(selectedDate) && (
        <>
          <p className="text-xs text-gray-500 mb-2">Quick 3-hour blocks</p>
          <div className="grid grid-cols-2 gap-2 mb-4">
            {quickBlocks.map((time) => (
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

          <p className="text-xs text-gray-500 mb-2">Or choose a custom time</p>
          <div className="flex gap-2 mb-4">
            <input
              type="time"
              value={customTime}
              onChange={(e) => setCustomTime(e.target.value)}
              className="flex-1 border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm"
            />
            <button
              onClick={() => book(customTime)}
              disabled={loading || !customTime}
              className="bg-[#5c7d4e] text-white px-4 rounded-xl text-sm font-medium disabled:opacity-50"
            >
              Book
            </button>
          </div>

          <label className="flex items-center gap-2 mb-4 text-sm">
            <input type="checkbox" checked={recurring} onChange={(e) => setRecurring(e.target.checked)} />
            Make this recurring (weekly)
          </label>

          <label className="block text-sm font-medium mb-1">Booking notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Any details for this booking…"
            maxLength={300}
            className="border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm w-full mb-3"
            rows={2}
          />

          <label className="block text-sm font-medium mb-1">Family notes (saved for next time)</label>
          <textarea
            value={familyNotes}
            onChange={(e) => setFamilyNotes(e.target.value)}
            placeholder="Allergies, bedtime, special instructions…"
            maxLength={300}
            className="border border-[#f0ebe3] rounded-xl px-3 py-2.5 text-sm w-full mb-4"
            rows={2}
          />
        </>
      )}

      {message && (
        <p className={`text-sm mt-2 ${message.includes('Could not') || message.includes('Please') || message.includes('not available') ? 'text-red-600' : 'text-green-700'}`}>
          {message}
        </p>
      )}
    </div>
  )
}