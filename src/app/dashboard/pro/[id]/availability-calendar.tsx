'use client'

import { useState, useMemo } from 'react'
import { useRouter } from 'next/navigation'

const dayOrder = ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday']
const shortDays: Record<string,string> = { 
  Monday:'Mon', Tuesday:'Tue', Wednesday:'Wed', Thursday:'Thu', 
  Friday:'Fri', Saturday:'Sat', Sunday:'Sun' 
}

type Slot = { day_of_week: string; start_time: string; end_time: string }

interface Props {
  proId: string
  availability: Slot[]
  availableNow?: boolean
  city?: string
  fullName?: string
  bio?: string
  hourlyRate?: number
  certs?: string[]
}

function parseTime(t: string) { 
  const [h,m] = (t||'0:0').split(':').map(Number); 
  return h*60+(m||0) 
}

function formatTime(mins: number) {
  const h = Math.floor(mins/60), m = mins%60, ampm = h>=12?'PM':'AM', h12 = h%12||12
  return `${h12}:${m.toString().padStart(2,'0')} ${ampm}`
}

export default function AvailabilityCalendar({ 
  proId, availability, availableNow, city, fullName, bio, hourlyRate, certs=[] 
}: Props) {
  const [selectedDate, setSelectedDate] = useState('')
  const [customTime, setCustomTime] = useState('')
  const router = useRouter()

  const grouped = useMemo(() => {
    const g: Record<string,Slot[]> = {}
    dayOrder.forEach(d => g[d]=[])
    availability.forEach(s => { if (g[s.day_of_week]) g[s.day_of_week].push(s) })
    return g
  }, [availability])

  const summary = useMemo(() => {
    return dayOrder.filter(d => grouped[d].length).map(d => {
      const s = grouped[d][0]
      return `${shortDays[d]} ${s.start_time.slice(0,5)}–${s.end_time.slice(0,5)}`
    }).join(' · ') || 'No availability set'
  }, [grouped])

  const nextBlocks = useMemo(() => {
    const blocks: {label:string,date:string,time:string,fullLabel:string}[] = []
    const today = new Date(); today.setHours(0,0,0,0)
    for (let i=0; i<21 && blocks.length<6; i++) {
      const d = new Date(today); d.setDate(today.getDate()+i)
      const dayName = dayOrder[(d.getDay()+6)%7]
      grouped[dayName]?.forEach(slot => {
        const start = parseTime(slot.start_time), end = parseTime(slot.end_time)
        for (let t=start; t+180<=end && blocks.length<6; t+=60) {
          const dateStr = d.toISOString().slice(0,10)
          const timeStr = formatTime(t)
          blocks.push({ 
            label: timeStr, 
            fullLabel: `${shortDays[dayName]} ${d.getDate()}`,
            date: dateStr, 
            time: timeStr 
          })
        }
      })
    }
    return blocks
  }, [grouped])

  const dayBlocks = useMemo(() => {
    if (!selectedDate) return []
    const d = new Date(selectedDate)
    const dayName = dayOrder[(d.getDay()+6)%7]
    const blocks: string[] = []
    grouped[dayName]?.forEach(slot => {
      const start = parseTime(slot.start_time), end = parseTime(slot.end_time)
      for (let t=start; t+180<=end; t+=60) blocks.push(formatTime(t))
    })
    return [...new Set(blocks)]
  }, [selectedDate, grouped])

  function goToBooking(date: string, time: string, isNow=false) {
    router.push(`/dashboard/book?${new URLSearchParams({ proId, date, time, ...(isNow?{now:'1'}:{}) })}`)
  }

  return (
    <div className="space-y-6">
      {/* Profile summary */}
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3]">
        <h1 className="text-2xl font-semibold text-[#2c2c2c]">{fullName}</h1>
        {bio && <p className="text-gray-600 mt-2 text-sm leading-relaxed">{bio}</p>}
        <p className="text-sm text-gray-500 mt-3">{summary}</p>
        {hourlyRate && <p className="text-sm font-medium mt-1">${hourlyRate}/hr</p>}
        {certs.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4">
            {certs.map(c => <span key={c} className="bg-blue-50 text-blue-800 text-xs px-2.5 py-1 rounded-full">{c}</span>)}
          </div>
        )}
      </div>

      {/* Available Now */}
      {availableNow && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 flex items-center justify-between">
          <div>
            <p className="font-medium text-green-800">Available Now</p>
            <p className="text-sm text-green-700">Approx arrival {city ? `in ${city}` : '~20–40 min'}</p>
          </div>
          <button onClick={() => {
            const now = new Date()
            goToBooking(now.toISOString().slice(0,10), formatTime(now.getHours()*60 + now.getMinutes()+30), true)
          }} className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium">
            Book Now
          </button>
        </div>
      )}

      {/* Next available - OpenTable style */}
      {nextBlocks.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
          <p className="text-sm font-medium text-gray-700 mb-3">Next available</p>
          <div className="flex flex-wrap gap-2">
            {nextBlocks.map((b,i) => (
              <button 
                key={i} 
                onClick={() => goToBooking(b.date, b.time)} 
                className="bg-[#5c7d4e] hover:bg-[#4a6840] text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
              >
                {b.label}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {nextBlocks[0]?.fullLabel} and more
          </p>
        </div>
      )}

      {/* Date + times - OpenTable style */}
      <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
        <p className="text-sm font-medium text-gray-700 mb-3">Select a date</p>
        <input 
          type="date" 
          value={selectedDate} 
          onChange={e => setSelectedDate(e.target.value)} 
          min={new Date().toISOString().slice(0,10)} 
          className="border border-gray-200 rounded-lg px-4 py-2.5 w-full text-sm mb-5 focus:outline-none focus:border-[#5c7d4e]" 
        />
        
        {selectedDate && dayBlocks.length > 0 && (
          <>
            <p className="text-sm font-medium text-gray-700 mb-3">Available times</p>
            <div className="flex flex-wrap gap-2">
              {dayBlocks.map(time => (
                <button 
                  key={time} 
                  onClick={() => goToBooking(selectedDate, time)} 
                  className="bg-[#5c7d4e] hover:bg-[#4a6840] text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
                >
                  {time}
                </button>
              ))}
            </div>
          </>
        )}

        {selectedDate && dayBlocks.length === 0 && (
          <p className="text-sm text-gray-500">No availability on this date.</p>
        )}

        {selectedDate && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-xs text-gray-500 mb-2">Or pick a custom time</p>
            <div className="flex gap-2">
              <input 
                type="time" 
                value={customTime} 
                onChange={e => setCustomTime(e.target.value)} 
                className="flex-1 border border-gray-200 rounded-lg px-4 py-2.5 text-sm" 
              />
              <button 
                onClick={() => customTime && goToBooking(selectedDate, customTime)} 
                disabled={!customTime} 
                className="bg-[#5c7d4e] text-white px-5 rounded-lg text-sm font-medium disabled:opacity-50"
              >
                Continue
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}