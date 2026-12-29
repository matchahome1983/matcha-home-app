'use client'

import { useEffect, useState } from 'react'

const b64 = (s: string) => { const p = '='.repeat((4 - (s.length % 4)) % 4); const r = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from([...r].map(c => c.charCodeAt(0))) }

// Turns phone and computer alerts on or off for this device.
export default function PushToggle() {
  const [state, setState] = useState<'checking' | 'unsupported' | 'off' | 'on' | 'blocked'>('checking')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY

  useEffect(() => {
    if (!key || !('serviceWorker' in navigator) || !('PushManager' in window)) return setState('unsupported')
    if (Notification.permission === 'denied') return setState('blocked')
    navigator.serviceWorker.getRegistration('/sw.js').then(async reg => setState(reg && (await reg.pushManager.getSubscription()) ? 'on' : 'off')).catch(() => setState('off'))
  }, [key])

  async function turnOn() {
    setBusy(true); setErr('')
    try {
      const perm = await Notification.requestPermission()
      if (perm !== 'granted') { setState('blocked'); return }
      const reg = await navigator.serviceWorker.register('/sw.js'); await navigator.serviceWorker.ready
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64(key!) })
      const r = await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subscription: sub.toJSON() }) })
      if (!r.ok) throw new Error('save')
      setState('on')
    } catch { setErr('Could not turn on alerts. Try again.') } finally { setBusy(false) }
  }
  async function turnOff() {
    setBusy(true)
    try {
      const reg = await navigator.serviceWorker.getRegistration('/sw.js'); const sub = await reg?.pushManager.getSubscription()
      if (sub) { await fetch('/api/push/subscribe', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ remove: true, endpoint: sub.endpoint }) }); await sub.unsubscribe() }
      setState('off')
    } finally { setBusy(false) }
  }

  if (state === 'checking') return null
  return (
    <div className="bg-surface border border-line rounded-2xl p-4 space-y-2">
      <p className="font-medium">Alerts on this device</p>
      {state === 'unsupported' && <p className="text-sm text-muted">This browser cannot show alerts. On iPhone, tap Share, then Add to Home Screen, and open Matcha Home from there.</p>}
      {state === 'blocked' && <p className="text-sm text-muted">Alerts are blocked. Allow notifications for this site in your browser settings, then come back.</p>}
      {state === 'off' && <><p className="text-sm text-muted">Get a ping for booking requests, messages and openings, even when the app is closed.</p><button onClick={turnOn} disabled={busy} className="bg-matcha text-matcha-foreground rounded-full px-5 py-2 font-semibold disabled:opacity-60">{busy ? 'Turning on…' : 'Turn on alerts'}</button></>}
      {state === 'on' && <><p className="text-sm text-matcha font-medium">Alerts are on for this device.</p><button onClick={turnOff} disabled={busy} className="border border-line rounded-full px-5 py-2 font-medium">Turn off</button></>}
      {err && <p role="alert" className="text-sm text-red-700">{err}</p>}
    </div>
  )
}
