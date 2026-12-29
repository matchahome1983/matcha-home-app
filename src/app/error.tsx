'use client'

import { useEffect } from 'react'
import { reportError } from '@/lib/log'

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { reportError(error) }, [error])
  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <h1 className="text-3xl font-semibold mb-2">Something went wrong</h1>
        <p className="text-muted mb-6">That’s on us, and we have been told. Please try again. If it keeps happening, email support@matchahome.com.</p>
        <button onClick={reset} className="bg-matcha text-matcha-foreground font-semibold px-6 py-3 rounded-full">Try again</button>
      </div>
    </main>
  )
}
