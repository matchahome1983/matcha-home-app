'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'

// Invites people to add Matcha Home to their home screen, after they have come back a couple of times.
export default function InstallPrompt() {
  const path = usePathname()
  const [ev, setEv] = useState<any>(null)
  const [show, setShow] = useState(false)
  const [ios, setIos] = useState(false)
  useEffect(() => {
    try {
      if (window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone) return
      const until = Number(localStorage.getItem('mh_install_snooze') || 0); if (Date.now() < until) return
      const visits = Number(localStorage.getItem('mh_visits') || 0) + 1; localStorage.setItem('mh_visits', String(visits))
      if (visits < 3) return
      const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent) && /safari/i.test(navigator.userAgent)
      setIos(isIos); if (isIos) setShow(true)
      const h = (e: Event) => { e.preventDefault(); setEv(e); setShow(true) }
      window.addEventListener('beforeinstallprompt', h)
      return () => window.removeEventListener('beforeinstallprompt', h)
    } catch {}
  }, [])
  if (!show || path !== '/dashboard') return null
  const snooze = () => { try { localStorage.setItem('mh_install_snooze', String(Date.now() + 30 * 86400000)) } catch {} setShow(false) }
  return (
    <div className="max-w-6xl mx-auto w-full mb-4 bg-surface border border-line rounded-3xl p-4 sm:p-5 flex items-center gap-4">
      <img src="/icon-192.png" alt="" className="h-12 w-12 rounded-2xl shrink-0" />
      <div className="flex-1 min-w-0"><p className="font-semibold">Add Matcha Home to your home screen</p><p className="text-sm text-muted">{ios ? 'Tap the Share button, then “Add to Home Screen”. It opens like an app and can send you alerts.' : 'One tap to open it like an app, with alerts for new requests and openings.'}</p></div>
      {!ios && ev && <button onClick={async () => { ev.prompt(); await ev.userChoice; snooze() }} className="bg-matcha text-matcha-foreground font-semibold rounded-full px-5 py-2 shrink-0">Install</button>}
      <button onClick={snooze} aria-label="Not now" className="text-muted text-sm shrink-0">Not now</button>
    </div>
  )
}
