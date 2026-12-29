'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { reportError } from '@/lib/log'

// A broken page keeps the menu and navigation, so people can carry on.
export default function DashboardError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { reportError(error) }, [error])
  return (
    <div className="max-w-md mx-auto text-center bg-surface border border-line rounded-3xl p-8 mt-8">
      <h1 className="text-2xl font-semibold">This page hit a snag</h1>
      <p className="text-muted mt-2">We have been told and will fix it. You can try again or go back home.</p>
      <div className="flex justify-center gap-3 mt-6"><button onClick={reset} className="bg-matcha text-matcha-foreground font-semibold px-6 py-2.5 rounded-full">Try again</button><Link href="/dashboard" className="border border-line font-semibold px-6 py-2.5 rounded-full">Home</Link></div>
    </div>
  )
}
