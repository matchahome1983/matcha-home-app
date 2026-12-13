'use client'

import { useEffect, useRef, useState } from 'react'

declare global { interface Window { L?: any } }

function loadLeaflet(): Promise<any> {
  if (typeof window === 'undefined') return Promise.reject()
  if (window.L) return Promise.resolve(window.L)
  return new Promise((resolve, reject) => {
    if (!document.getElementById('leaflet-css')) {
      const l = document.createElement('link'); l.id = 'leaflet-css'; l.rel = 'stylesheet'; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.appendChild(l)
    }
    const s = document.createElement('script'); s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    s.onload = () => resolve(window.L); s.onerror = reject; document.body.appendChild(s)
  })
}

/** A map of the visit address. "Show my route" draws the driving route from where the Pro is now. */
export default function RouteMap({ lat, lng, address }: { lat: number; lng: number; address: string }) {
  const el = useRef<HTMLDivElement>(null)
  const mapRef = useRef<any>(null)
  const routeRef = useRef<any>(null)
  const [info, setInfo] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let dead = false
    loadLeaflet().then(L => {
      if (dead || !el.current || mapRef.current) return
      const map = L.map(el.current, { scrollWheelZoom: false }).setView([lat, lng], 14)
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap contributors' }).addTo(map)
      L.marker([lat, lng]).addTo(map).bindPopup(address)
      mapRef.current = map
    }).catch(() => setInfo('The map could not load. Use the navigation buttons below.'))
    return () => { dead = true; mapRef.current?.remove(); mapRef.current = null }
  }, [lat, lng, address])

  function route() {
    if (!navigator.geolocation) { setInfo('Location is not available on this device.'); return }
    setBusy(true); setInfo('')
    navigator.geolocation.getCurrentPosition(async pos => {
      try {
        const { latitude: a, longitude: b } = pos.coords
        const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${b},${a};${lng},${lat}?overview=full&geometries=geojson`)
        const j = await res.json()
        const r = j.routes?.[0]
        if (!r) throw new Error('none')
        const L = window.L, map = mapRef.current
        routeRef.current?.remove()
        routeRef.current = L.geoJSON(r.geometry, { style: { color: '#2f6b45', weight: 5 } }).addTo(map)
        L.circleMarker([a, b], { radius: 7, color: '#fff', weight: 2, fillColor: '#1d6fe0', fillOpacity: 1 }).addTo(routeRef.current)
        map.fitBounds(routeRef.current.getBounds(), { padding: [30, 30] })
        setInfo(`${Math.round(r.duration / 60)} min · ${(r.distance / 1609.34).toFixed(1)} mi by car (without traffic)`)
      } catch { setInfo('We could not plan a route. Use the navigation buttons below.') }
      setBusy(false)
    }, () => { setBusy(false); setInfo('Allow location access to see your route.') }, { timeout: 10000 })
  }

  return (
    <div>
      <div ref={el} className="h-64 sm:h-80 w-full rounded-2xl overflow-hidden border border-line bg-surface-subtle" role="img" aria-label={`Map of ${address}`} />
      <div className="flex flex-wrap items-center gap-3 mt-3">
        <button onClick={route} disabled={busy} className="bg-matcha text-matcha-foreground font-semibold px-4 py-2 rounded-full text-sm disabled:opacity-50">{busy ? 'Finding route…' : 'Show my route'}</button>
        {info && <p role="status" className="text-sm text-muted">{info}</p>}
      </div>
    </div>
  )
}
