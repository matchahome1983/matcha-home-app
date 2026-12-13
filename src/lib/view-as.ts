'use client'

import { useEffect, useState } from 'react'

const read = () => (typeof document !== 'undefined' && /(?:^|; )viewAs=pro/.test(document.cookie) ? 'pro' : 'client')

/** The role to show. Normal people see their own; an admin sees whichever side the View-as toggle chose. */
export function useEffectiveRole(profile: any): string | undefined {
  const [view, setView] = useState<'client' | 'pro'>('client')
  useEffect(() => {
    setView(read())
    const h = () => setView(read())
    window.addEventListener('viewAsChange', h)
    return () => window.removeEventListener('viewAsChange', h)
  }, [])
  if (!profile) return undefined
  return profile.role === 'admin' ? view : profile.role
}
