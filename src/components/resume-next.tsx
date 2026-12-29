'use client'
import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
// After sign-up or log-in from a shared Pro link, take the family to that Pro. Runs once.
export default function ResumeNext() {
  const router = useRouter()
  useEffect(() => {
    try {
      const nx = localStorage.getItem('mh_next')
      if (nx && /^\/dashboard\/pro\/[0-9a-f-]{36}$/.test(nx)) { localStorage.removeItem('mh_next'); router.replace(nx) }
    } catch {}
  }, [router])
  return null
}
