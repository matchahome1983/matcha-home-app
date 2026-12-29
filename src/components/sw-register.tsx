'use client'
import { useEffect } from 'react'
// Lets the app open offline (shows a friendly page) and receive phone alerts. Production only.
export default function SwRegister() {
  useEffect(() => { if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {}) }, [])
  return null
}
