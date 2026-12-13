'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { getBookingRoute } from '@/app/dashboard/pro/[id]/actions'
import { mapLinks } from '@/lib/maps'
import RouteMap from '@/components/route-map'

type Data = { address: string; accessNotes: string | null; lat: number | null; lng: number | null }

// Pro: the visit address, a map, the route, and one-tap navigation, only after the booking is confirmed.
// Family: the address you gave, and when it is shared.
export default function AddressCard({ bookingId, isPro, status }: { bookingId: string; isPro: boolean; status: string }) {
  const [d, setD] = useState<Data | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [copied, setCopied] = useState(false)
  const allowed = !isPro || status === 'confirmed'

  useEffect(() => {
    if (!allowed) { setLoaded(true); return }
    if (isPro) getBookingRoute(bookingId).then(r => { if (r.ok) setD(r); setLoaded(true) })
    else createClient().rpc('get_booking_address', { p_booking: bookingId }).then(({ data }: any) => {
      const row = Array.isArray(data) ? data[0] : data
      if (row?.address) setD({ address: row.address, accessNotes: row.access_notes ?? null, lat: null, lng: null })
      setLoaded(true)
    })
  }, [bookingId, isPro, allowed])

  const box = 'bg-surface border border-line rounded-3xl p-6'
  if (isPro && !allowed) return <div className={box}><h2 className="font-semibold mb-1">Address and directions</h2><p className="text-sm text-muted">The address is shared once you confirm this booking.</p></div>
  if (!loaded) return <div className="skeleton h-40" />
  if (!d) return <div className={box}><h2 className="font-semibold mb-1">Address</h2><p className="text-sm text-muted">No address was saved for this booking.</p></div>

  const links = mapLinks(d.address, d.lat, d.lng)
  const btn = 'border border-line bg-surface hover:bg-surface-subtle px-4 py-2 rounded-full text-sm font-semibold'
  return (
    <div className={box}>
      <h2 className="font-semibold mb-1">{isPro ? 'Address and directions' : 'Your address'}</h2>
      <p className="text-ink">{d.address}</p>
      {d.accessNotes && <p className="text-sm text-muted mt-1">Access: {d.accessNotes}</p>}
      {!isPro && <p className="text-xs text-muted mt-2">Your Pro sees this only after they confirm the booking.</p>}
      {isPro && (
        <>
          <div className="flex flex-wrap gap-2 mt-4">
            <a className={btn} href={links.waze} target="_blank" rel="noreferrer">Open in Waze</a>
            <a className={btn} href={links.google} target="_blank" rel="noreferrer">Google Maps</a>
            <a className={btn} href={links.apple} target="_blank" rel="noreferrer">Apple Maps</a>
            <button className={btn} onClick={async () => { try { await navigator.clipboard.writeText(d.address); setCopied(true); setTimeout(() => setCopied(false), 2000) } catch {} }}>{copied ? 'Copied' : 'Copy address'}</button>
          </div>
          {d.lat != null && d.lng != null && <div className="mt-4"><RouteMap lat={d.lat} lng={d.lng} address={d.address} /></div>}
        </>
      )}
    </div>
  )
}
