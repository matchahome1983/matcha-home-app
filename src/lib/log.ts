'use client'

let sent: number[] = []
// Sends a browser error to our own error log. Never throws, never floods (5 per minute).
export function reportError(err: unknown, where = '') {
  try {
    const now = Date.now(); sent = sent.filter(t => now - t < 60000)
    if (sent.length >= 5) return
    sent.push(now)
    const e = err as any
    const body = JSON.stringify({ message: String(e?.message || err || 'Unknown error').slice(0, 500), stack: String(e?.stack || '').slice(0, 2000), url: (where || window.location.pathname).slice(0, 300) })
    if (navigator.sendBeacon) navigator.sendBeacon('/api/log-error', new Blob([body], { type: 'application/json' }))
    else fetch('/api/log-error', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body, keepalive: true })
  } catch {}
}
