'use client'

import { useEffect, useMemo, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import BookingRequestForm from './booking-request-form'
import {
  AvailabilitySlot, Busy, Eta, HORIZON_DAYS,
  addDays, dayLabel, durationLabel, formatMinutes, formatTimeMs, hourOfMs,
  openSlotsForDate, parseHM, weekdayName, ymdInTz,
} from '@/lib/scheduling'

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SHORT: Record<string, string> = {
  Monday: 'Mon', Tuesday: 'Tue', Wednesday: 'Wed', Thursday: 'Thu', Friday: 'Fri', Saturday: 'Sat', Sunday: 'Sun',
}
const DURATIONS = [60, 120, 180, 240]

type Selection = { mode: 'scheduled'; startMs: number } | { mode: 'instant' } | null

interface Props {
  proId: string
  availability: AvailabilitySlot[]
  busy: Busy[]
  busyLoadFailed?: boolean
  serverNow: number
  availableNow?: boolean
  eta: Eta | null
  fullName?: string
  bio?: string
  hourlyRate?: number
  certs?: string[]
}

export default function AvailabilityCalendar({
  proId, availability, busy, busyLoadFailed, serverNow, availableNow, eta, fullName, bio, hourlyRate, certs = [],
}: Props) {
  const todayYmd = ymdInTz(serverNow)
  const [durationMin, setDurationMin] = useState(120)
  const [monthKey, setMonthKey] = useState(todayYmd.slice(0, 7))
  const [selectedYmd, setSelectedYmd] = useState('')
  const [selection, setSelection] = useState<Selection>(null)
  const [liveNow, setLiveNow] = useState(!!availableNow)

  // If the Pro switches "Available now" on or off while this page is open, update right away.
  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`pro-availability-${proId}`)
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles', filter: `id=eq.${proId}` },
        (payload: any) => setLiveNow(!!payload.new.available_now),
      )
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [proId])

  // Open start times for every day in the booking window, for the chosen visit length.
  const slotsByDay = useMemo(() => {
    const m: Record<string, number[]> = {}
    for (let i = 0; i <= HORIZON_DAYS; i++) {
      const ymd = addDays(todayYmd, i)
      m[ymd] = openSlotsForDate(ymd, availability, busy, durationMin, serverNow)
    }
    return m
  }, [availability, busy, durationMin, serverNow, todayYmd])

  const worksOn = useMemo(() => new Set(availability.map(a => a.day_of_week)), [availability])

  // "Next available": the first opening on each of the next three days that have one.
  const nextChips = useMemo(() => {
    const out: { ymd: string; ms: number }[] = []
    for (let i = 0; i <= HORIZON_DAYS && out.length < 3; i++) {
      const ymd = addDays(todayYmd, i)
      const first = slotsByDay[ymd]?.[0]
      if (first != null) out.push({ ymd, ms: first })
    }
    return out
  }, [slotsByDay, todayYmd])

  const weeklySummary = useMemo(() => {
    const parts = WEEK.filter(d => worksOn.has(d)).map(d => {
      const times = availability
        .filter(a => a.day_of_week === d)
        .sort((a, b) => parseHM(a.start_time) - parseHM(b.start_time))
        .map(a => `${formatMinutes(parseHM(a.start_time))}–${formatMinutes(parseHM(a.end_time))}`)
        .join(', ')
      return `${SHORT[d]} ${times}`
    })
    return parts.join(' · ') || 'No availability set'
  }, [availability, worksOn])

  // Month grid
  const [yy, mm] = monthKey.split('-').map(Number)
  const firstDow = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
  const monthLabel = new Date(Date.UTC(yy, mm - 1, 1)).toLocaleDateString('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  })
  const lastYmd = addDays(todayYmd, HORIZON_DAYS)
  const canGoBack = monthKey > todayYmd.slice(0, 7)
  const canGoForward = monthKey < lastYmd.slice(0, 7)

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(yy, mm - 1 + delta, 1))
    setMonthKey(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`)
  }

  function dayStatus(ymd: string) {
    const n = slotsByDay[ymd]?.length ?? 0
    if (n >= 6) return { tone: 'open', label: 'Open' }
    if (n >= 1) return { tone: 'few', label: 'Few' }
    return { tone: 'none', label: worksOn.has(weekdayName(ymd)) ? 'Full' : 'Off' }
  }

  const TONES: Record<string, string> = {
    open: 'bg-green-100 text-green-900 border-green-200 hover:bg-green-200',
    few: 'bg-amber-100 text-amber-900 border-amber-200 hover:bg-amber-200',
    none: 'bg-gray-50 text-gray-400 border-gray-100',
  }

  function pickSlot(ymd: string, ms: number) {
    setSelectedYmd(ymd)
    setMonthKey(ymd.slice(0, 7))
    setSelection({ mode: 'scheduled', startMs: ms })
  }

  const selectedSlots = selectedYmd ? slotsByDay[selectedYmd] || [] : []
  const groups = [
    { name: 'Morning', slots: selectedSlots.filter(ms => hourOfMs(ms) < 12) },
    { name: 'Afternoon', slots: selectedSlots.filter(ms => hourOfMs(ms) >= 12 && hourOfMs(ms) < 17) },
    { name: 'Evening', slots: selectedSlots.filter(ms => hourOfMs(ms) >= 17) },
  ].filter(g => g.slots.length)

  // Only offer Book now while the Pro is available now and can arrive soon enough.
  const nowEta = liveNow && eta && eta.status !== 'unavailable' ? eta : null
  const instantDuration = nowEta ? Math.min(durationMin, nowEta.maxDuration) : durationMin

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3]">
        <h1 className="text-2xl font-semibold text-[#2c2c2c]">{fullName}</h1>
        {bio && <p className="text-gray-600 mt-2 text-sm leading-relaxed">{bio}</p>}
        <p className="text-sm text-gray-500 mt-3">{weeklySummary}</p>
        {hourlyRate && <p className="text-sm font-medium mt-1">${hourlyRate}/hr</p>}
        {certs.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-4">
            {certs.map(c => <span key={c} className="bg-blue-50 text-blue-800 text-xs px-2.5 py-1 rounded-full">{c}</span>)}
          </div>
        )}
      </div>

      {nowEta && (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-5 flex items-center justify-between gap-4">
          <div>
            <p className="font-medium text-green-800">Available now</p>
            <p className="text-sm text-green-700">
              {nowEta.status === 'ok'
                ? `Arrives in about ${nowEta.low}–${nowEta.high} min`
                : 'Arrival time confirmed after booking'}
            </p>
            <p className="text-xs text-green-600 mt-0.5">Estimate includes a 15 min buffer</p>
          </div>
          <button
            onClick={() => setSelection({ mode: 'instant' })}
            className="bg-green-600 hover:bg-green-700 text-white px-5 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap"
          >
            Book now
          </button>
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
        <p className="text-sm font-medium text-gray-700 mb-3">How long do you need?</p>
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map(d => (
            <button
              key={d}
              type="button"
              onClick={() => { setDurationMin(d); setSelection(null) }}
              aria-pressed={durationMin === d}
              className={`px-4 py-2 rounded-full text-sm border ${
                durationMin === d
                  ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                  : 'border-[#f0ebe3] text-gray-700 hover:bg-gray-50'
              }`}
            >
              {durationLabel(d)}
            </button>
          ))}
        </div>
      </div>

      {busyLoadFailed && (
        <p className="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-xl px-3 py-2">
          We couldn’t load every booked time, so some times shown may already be taken. We check again when you book.
        </p>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
        <p className="text-sm font-medium text-gray-700 mb-3">Next available</p>
        {nextChips.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {nextChips.map(c => (
              <button
                key={c.ms}
                onClick={() => pickSlot(c.ymd, c.ms)}
                className="bg-[#5c7d4e] hover:bg-[#4a6840] text-white text-sm font-medium px-4 py-2 rounded-md transition-colors"
              >
                {dayLabel(c.ymd, todayYmd)} {formatTimeMs(c.ms)}
              </button>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-600">
            No openings in the next {HORIZON_DAYS} days for a {durationLabel(durationMin)} visit.
            Try a shorter visit or check back soon.
          </p>
        )}
      </div>

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button" onClick={() => shiftMonth(-1)} disabled={!canGoBack}
            aria-label="Previous month"
            className="px-3 py-1.5 rounded-lg border border-[#f0ebe3] text-sm disabled:opacity-30"
          >
            ‹
          </button>
          <p className="text-sm font-medium text-gray-700">{monthLabel}</p>
          <button
            type="button" onClick={() => shiftMonth(1)} disabled={!canGoForward}
            aria-label="Next month"
            className="px-3 py-1.5 rounded-lg border border-[#f0ebe3] text-sm disabled:opacity-30"
          >
            ›
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1 text-center text-xs text-gray-500 mb-1">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => <div key={d}>{d}</div>)}
        </div>

        <div className="grid grid-cols-7 gap-1">
          {Array.from({ length: firstDow }).map((_, i) => <div key={`b${i}`} />)}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1
            const ymd = `${monthKey}-${String(day).padStart(2, '0')}`
            if (ymd < todayYmd || ymd > lastYmd) {
              return <div key={ymd} className="py-2 text-center text-xs text-gray-300">{day}</div>
            }
            const st = dayStatus(ymd)
            const disabled = st.tone === 'none'
            return (
              <button
                key={ymd}
                type="button"
                disabled={disabled}
                onClick={() => { setSelectedYmd(ymd); setSelection(null) }}
                aria-label={`${dayLabel(ymd, todayYmd)}, ${st.label}`}
                className={`flex flex-col items-center rounded-lg border py-1.5 transition-colors ${TONES[st.tone]} ${
                  selectedYmd === ymd ? 'ring-2 ring-[#5c7d4e]' : ''
                }`}
              >
                <span className="text-sm font-medium">{day}</span>
                <span className="text-[10px] leading-tight">{st.label}</span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-gray-500">
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-green-100 border border-green-200" />Open</span>
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-amber-100 border border-amber-200" />Few times left</span>
          <span className="flex items-center gap-1.5"><i className="w-3 h-3 rounded bg-gray-50 border border-gray-200" />Full or off</span>
        </div>

        {selectedYmd && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-sm font-medium text-gray-700 mb-3">
              {dayLabel(selectedYmd, todayYmd)} · {durationLabel(durationMin)} visit
            </p>
            {groups.length === 0 && <p className="text-sm text-gray-500">No times left on this day.</p>}
            {groups.map(g => (
              <div key={g.name} className="mb-3">
                <p className="text-xs text-gray-500 mb-1.5">{g.name}</p>
                <div className="flex flex-wrap gap-2">
                  {g.slots.map(ms => {
                    const active = selection?.mode === 'scheduled' && selection.startMs === ms
                    return (
                      <button
                        key={ms}
                        onClick={() => pickSlot(selectedYmd, ms)}
                        aria-pressed={active}
                        className={`text-sm font-medium px-4 py-2 rounded-md transition-colors ${
                          active ? 'bg-[#2f4a27] text-white' : 'bg-[#5c7d4e] hover:bg-[#4a6840] text-white'
                        }`}
                      >
                        {formatTimeMs(ms)}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {selection?.mode === 'scheduled' && (
        <BookingRequestForm
          key={`s-${selection.startMs}-${durationMin}`}
          proId={proId}
          mode="scheduled"
          startMs={selection.startMs}
          durationMin={durationMin}
          summary={`${dayLabel(ymdInTz(selection.startMs), todayYmd)} · ${formatTimeMs(selection.startMs)}–${formatTimeMs(selection.startMs + durationMin * 60000)}`}
          onCancel={() => setSelection(null)}
        />
      )}

      {selection?.mode === 'instant' && nowEta && (
        <BookingRequestForm
          key={`i-${instantDuration}`}
          proId={proId}
          mode="instant"
          durationMin={instantDuration}
          summary="Starts as soon as the Pro arrives"
          etaLow={nowEta.low}
          etaHigh={nowEta.high}
          showArrivalRange={nowEta.status === 'ok'}
          onCancel={() => setSelection(null)}
        />
      )}
    </div>
  )
}
