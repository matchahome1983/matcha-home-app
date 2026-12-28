'use client'

import { useEffect, useMemo, useState } from 'react'
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Clock,
  Sparkles,
  Zap,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import BookingRequestForm from './booking-request-form'
import { getArrivalEstimate } from './actions'
import WaitlistButton from '@/components/waitlist-button'
import {
  AvailabilitySlot,
  Busy,
  Eta,
  HORIZON_DAYS,
  addDays,
  dayLabel,
  durationLabel,
  formatTimeMs,
  hourOfMs,
  openSlotsForDate,
  weekdayName,
  ymdInTz,
} from '@/lib/scheduling'

const DURATIONS = [60, 120, 180, 240]

type Selection =
  | { mode: 'scheduled'; startMs: number }
  | { mode: 'instant' }
  | null

interface Props {
  proId: string
  availability: AvailabilitySlot[]
  busy: Busy[]
  busyLoadFailed?: boolean
  serverNow: number
  availableNow?: boolean
  eta: Eta | null
  isPlus?: boolean
  initialSlot?: number
  initialDuration?: number
  defaultNotes?: string
  services?: string[]
  rates?: Record<string, Record<string, string>>
}

export default function AvailabilityCalendar({
  proId,
  availability,
  busy,
  busyLoadFailed,
  serverNow,
  availableNow,
  eta,
  isPlus = false, initialSlot,
  initialDuration,
  defaultNotes,
  services = [],
  rates = {},
}: Props) {
  const todayYmd = ymdInTz(serverNow)
  const [durationMin, setDurationMin] = useState(initialDuration && initialDuration >= 60 && initialDuration <= 480 && initialDuration % 30 === 0 ? initialDuration : 120)
  const [monthKey, setMonthKey] = useState(todayYmd.slice(0, 7))
  const [selectedYmd, setSelectedYmd] = useState('')
  const [selection, setSelection] = useState<Selection>(null)

  // When a time or "Book now" is picked, the form opens below the calendar. Scroll it into view so the tap visibly does something.
  useEffect(() => {
    if (!selection) return
    const t = setTimeout(() => document.getElementById('booking-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
    return () => clearTimeout(t)
  }, [selection])
  const [liveNow, setLiveNow] = useState(!!availableNow)
  const [etaLive, setEtaLive] = useState<Eta | null>(eta)
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null)
  const [locBusy, setLocBusy] = useState(false)
  const [locMsg, setLocMsg] = useState('')

  useEffect(() => {
    const supabase = createClient()
    const channel = supabase
      .channel(`pro-availability-${proId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `id=eq.${proId}`,
        },
        (payload: any) => setLiveNow(!!payload.new.available_now)
      )
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [proId])

  const slotsByDay = useMemo(() => {
    const m: Record<string, number[]> = {}
    for (let i = 0; i <= HORIZON_DAYS; i++) {
      const ymd = addDays(todayYmd, i)
      m[ymd] = openSlotsForDate(ymd, availability, busy, durationMin, serverNow)
    }
    return m
  }, [availability, busy, durationMin, serverNow, todayYmd])

  const worksOn = useMemo(
    () => new Set(availability.map((a) => a.day_of_week)),
    [availability]
  )

  const nextChips = useMemo(() => {
    const out: { ymd: string; ms: number }[] = []
    for (let i = 0; i <= HORIZON_DAYS && out.length < 3; i++) {
      const ymd = addDays(todayYmd, i)
      const first = slotsByDay[ymd]?.[0]
      if (first != null) out.push({ ymd, ms: first })
    }
    return out
  }, [slotsByDay, todayYmd])

  const [yy, mm] = monthKey.split('-').map(Number)
  const firstDow = new Date(Date.UTC(yy, mm - 1, 1)).getUTCDay()
  const daysInMonth = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
  const monthLabel = new Date(Date.UTC(yy, mm - 1, 1)).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const lastYmd = addDays(todayYmd, HORIZON_DAYS)
  const canGoBack = monthKey > todayYmd.slice(0, 7)
  const canGoForward = monthKey < lastYmd.slice(0, 7)

  function shiftMonth(delta: number) {
    const d = new Date(Date.UTC(yy, mm - 1 + delta, 1))
    setMonthKey(
      `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`
    )
  }

  function dayStatus(ymd: string) {
    const n = slotsByDay[ymd]?.length ?? 0
    if (n >= 6) return { tone: 'open', label: 'Open' }
    if (n >= 1) return { tone: 'few', label: 'Few' }
    return {
      tone: 'none',
      label: worksOn.has(weekdayName(ymd)) ? 'Full' : 'Off',
    }
  }

  const TONES: Record<string, string> = {
    open: 'bg-sage-soft text-matcha border-matcha/25 hover:border-matcha/60',
    few: 'bg-amber-50 text-amber-900 border-amber-200 hover:bg-amber-100 dark:bg-amber-950/40 dark:text-amber-200 dark:border-amber-800/60',
    none: 'bg-surface-subtle/60 text-muted/60 border-line/60',
  }

  function pickSlot(ymd: string, ms: number) {
    setSelectedYmd(ymd)
    setMonthKey(ymd.slice(0, 7))
    setSelection({ mode: 'scheduled', startMs: ms })
  }

  // Arriving from a result card with a chosen time: open that time's booking form right away.
  useEffect(() => {
    if (!initialSlot) return
    const ymd = ymdInTz(initialSlot)
    if (slotsByDay[ymd]?.includes(initialSlot)) pickSlot(ymd, initialSlot)
  }, [initialSlot])


  const selectedSlots = selectedYmd ? slotsByDay[selectedYmd] || [] : []
  const groups = [
    {
      name: 'Morning',
      slots: selectedSlots.filter((ms) => hourOfMs(ms) < 12),
    },
    {
      name: 'Afternoon',
      slots: selectedSlots.filter((ms) => hourOfMs(ms) >= 12 && hourOfMs(ms) < 17),
    },
    { name: 'Evening', slots: selectedSlots.filter((ms) => hourOfMs(ms) >= 17) },
  ].filter((g) => g.slots.length)

  // Uses the family's current location only to work out minutes; the Pro's location stays on the server.
  function refine() {
    if (!navigator.geolocation) { setLocMsg('Location is not available on this device.'); return }
    setLocBusy(true); setLocMsg('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const here = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        const r = await getArrivalEstimate({ proId, lat: here.lat, lng: here.lng })
        setLocBusy(false)
        if (r.ok && r.status !== 'unavailable') {
          setCoords(here)
          setEtaLive({ status: r.status, low: r.low!, high: r.high!, maxDuration: r.maxDuration ?? 120 })
        } else setLocMsg('This Pro cannot arrive soon from your location right now.')
      },
      () => { setLocBusy(false); setLocMsg('We could not get your location. The estimate above is still shown.') },
      { timeout: 10000, maximumAge: 120000 },
    )
  }

  const nowEta = liveNow && etaLive && etaLive.status !== 'unavailable' ? etaLive : null
  const instantDuration = nowEta
    ? Math.min(durationMin, nowEta.maxDuration)
    : durationMin

  return (
    <div className="space-y-5">
      {/* Available Now Banner */}
      {nowEta && (
        <div className="bg-sage-soft border border-matcha/25 rounded-3xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-matcha">
              <Zap className="h-3.5 w-3.5" />
              Available now
            </div>
            <p className="font-semibold text-base text-ink tabular-nums">
              Arrives in about {nowEta.low}–{nowEta.high} min{nowEta.status === 'ok' ? '' : ' (estimate)'}
            </p>
            <p className="text-xs text-muted">
              Estimate includes a 15 min buffer
            </p>
            <button type="button" onClick={refine} disabled={locBusy} className="text-xs font-semibold text-matcha underline underline-offset-4 disabled:opacity-50">
              {locBusy ? 'Finding you…' : coords ? 'Using your location' : 'Use my location for a better arrival time'}
            </button>
            {locMsg && <p className="text-xs text-muted">{locMsg}</p>}
          </div>

          {isPlus ? (
            <button
              type="button"
              onClick={() => setSelection({ mode: 'instant' })}
              className="bg-matcha hover:opacity-95 text-matcha-foreground px-5 py-2.5 rounded-full text-sm font-semibold whitespace-nowrap transition self-start sm:self-auto"
            >
              Book now
            </button>
          ) : (
            <a
              href="/dashboard/settings"
              className="text-xs font-semibold text-matcha underline underline-offset-4 whitespace-nowrap"
            >
              Instant Book is a Plus feature
            </a>
          )}
        </div>
      )}

      {selection?.mode === 'instant' && nowEta && (
        <div id="booking-form" className="scroll-mt-24">
        <BookingRequestForm
          key={`i-${instantDuration}`}
          proId={proId}
          services={services}
          rates={rates}
          mode="instant"
          durationMin={instantDuration}
          summary="Starts as soon as the Pro arrives"
          etaLow={nowEta.low}
          etaHigh={nowEta.high}
          clientCoords={coords}
          defaultNotes={defaultNotes}
          onCancel={() => setSelection(null)}
        />
        </div>
      )}

      {/* Visit Length Picker */}
      <div className="bg-surface rounded-3xl p-5 border border-line">
        <p className="text-sm font-semibold text-ink mb-3 flex items-center gap-2">
          <Clock className="h-4 w-4 text-matcha" />
          How long do you need?
        </p>
        <div className="flex flex-wrap gap-2">
          {DURATIONS.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => {
                setDurationMin(d)
                setSelection(null)
              }}
              aria-pressed={durationMin === d}
              className={`px-4 py-2 rounded-full text-sm font-medium border transition tabular-nums ${
                durationMin === d
                  ? 'bg-matcha text-matcha-foreground border-matcha'
                  : 'bg-surface border-line text-ink hover:bg-surface-subtle'
              }`}
            >
              {durationLabel(d)}
            </button>
          ))}
        </div>
      </div>

      {busyLoadFailed && (
        <p className="text-xs text-amber-900 bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3">
          We couldn’t load every booked time, so some times shown may already be taken. We check again when you book.
        </p>
      )}

      {/* Next Available Quick Chips */}
      <div className="bg-surface rounded-3xl p-5 border border-line">
        <p className="text-sm font-semibold text-ink mb-3 flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-matcha" />
          Next available
        </p>
        {nextChips.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {nextChips.map((c) => (
              <button
                key={c.ms}
                type="button"
                onClick={() => pickSlot(c.ymd, c.ms)}
                className="bg-matcha hover:opacity-95 text-matcha-foreground text-sm font-medium px-4 py-2 rounded-full transition tabular-nums"
              >
                {dayLabel(c.ymd, todayYmd)} · {formatTimeMs(c.ms)}
              </button>
            ))}
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted">
              No openings in the next {HORIZON_DAYS} days for a{' '}
              {durationLabel(durationMin)} visit. Try a shorter visit, or ask to be told when times open up.
            </p>
            <WaitlistButton proId={proId} />
          </div>
        )}
      </div>

      {/* Month Calendar & Time Slots */}
      <div className="bg-surface rounded-3xl p-5 border border-line">
        <div className="flex items-center justify-between mb-4">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            disabled={!canGoBack}
            aria-label="Previous month"
            className="h-9 w-9 rounded-full border border-line flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-30 transition"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <p className="text-sm font-semibold text-ink flex items-center gap-2">
            <Calendar className="h-4 w-4 text-matcha" />
            {monthLabel}
          </p>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            disabled={!canGoForward}
            aria-label="Next month"
            className="h-9 w-9 rounded-full border border-line flex items-center justify-center text-ink hover:bg-surface-subtle disabled:opacity-30 transition"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-xs font-medium text-muted mb-2">
          {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map((d) => (
            <div key={d}>{d}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {Array.from({ length: firstDow }).map((_, i) => (
            <div key={`b${i}`} />
          ))}
          {Array.from({ length: daysInMonth }).map((_, i) => {
            const day = i + 1
            const ymd = `${monthKey}-${String(day).padStart(2, '0')}`
            if (ymd < todayYmd || ymd > lastYmd) {
              return (
                <div
                  key={ymd}
                  className="py-2 text-center text-xs text-muted/40 tabular-nums"
                >
                  {day}
                </div>
              )
            }
            const st = dayStatus(ymd)
            const disabled = st.tone === 'none'
            const isSelected = selectedYmd === ymd
            return (
              <button
                key={ymd}
                type="button"
                disabled={disabled}
                onClick={() => {
                  setSelectedYmd(ymd)
                  setSelection(null)
                }}
                aria-label={`${dayLabel(ymd, todayYmd)}, ${st.label}`}
                className={`flex flex-col items-center rounded-2xl border py-1.5 transition tabular-nums ${
                  TONES[st.tone]
                } ${isSelected ? 'ring-2 ring-matcha border-matcha' : ''}`}
              >
                <span className="text-sm font-semibold">{day}</span>
                <span className="text-[10px] leading-tight font-medium">
                  {st.label}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap gap-x-4 gap-y-1.5 mt-4 pt-3 border-t border-line text-xs text-muted">
          <span className="flex items-center gap-1.5">
            <i className="w-3 h-3 rounded bg-sage-soft border border-matcha/30" />
            Open
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-3 h-3 rounded bg-amber-100 border border-amber-200" />
            Few times left
          </span>
          <span className="flex items-center gap-1.5">
            <i className="w-3 h-3 rounded bg-surface-subtle border border-line" />
            Full or off
          </span>
        </div>

        {selectedYmd && (
          <div className="mt-5 pt-5 border-t border-line">
            <p className="text-sm font-semibold text-ink mb-3 tabular-nums">
              {dayLabel(selectedYmd, todayYmd)} · {durationLabel(durationMin)} visit
            </p>
            {groups.length === 0 && (
              <p className="text-sm text-muted">No times left on this day.</p>
            )}
            {groups.map((g) => (
              <div key={g.name} className="mb-4 last:mb-0">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted mb-2">
                  {g.name}
                </p>
                <div className="flex flex-wrap gap-2">
                  {g.slots.map((ms) => {
                    const active =
                      selection?.mode === 'scheduled' && selection.startMs === ms
                    return (
                      <button
                        key={ms}
                        type="button"
                        onClick={() => pickSlot(selectedYmd, ms)}
                        aria-pressed={active}
                        className={`text-sm font-medium px-4 py-2 rounded-full transition tabular-nums ${
                          active
                            ? 'bg-ink text-canvas'
                            : 'bg-matcha hover:opacity-95 text-matcha-foreground'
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
        <div id="booking-form" className="scroll-mt-24">
        <BookingRequestForm
          key={`s-${selection.startMs}-${durationMin}`}
          proId={proId}
          services={services}
          rates={rates}
          mode="scheduled"
          startMs={selection.startMs}
          durationMin={durationMin}
          summary={`${dayLabel(
            ymdInTz(selection.startMs),
            todayYmd
          )} · ${formatTimeMs(selection.startMs)}–${formatTimeMs(
            selection.startMs + durationMin * 60000
          )}`}
          onCancel={() => setSelection(null)}
        />
        </div>
      )}

    </div>
  )
}
