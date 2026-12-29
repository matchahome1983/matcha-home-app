'use client'

import { useEffect } from 'react'
import { reportError } from '@/lib/log'

// Last-resort page if the whole app fails to load. Inline styles on purpose: nothing else may be available.
export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  useEffect(() => { reportError(error, 'global') }, [error])
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: 'system-ui, sans-serif', background: '#fafaf8', color: '#1c2b22' }}>
        <main style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center' }}>
          <div style={{ maxWidth: 380 }}>
            <h1 style={{ fontSize: 26, margin: '0 0 8px' }}>Something went wrong</h1>
            <p style={{ color: '#5f6b64', lineHeight: 1.5 }}>That’s on us, and we have been told. Please try again.</p>
            <button onClick={reset} style={{ marginTop: 16, background: '#2f6b45', color: '#fff', fontWeight: 600, border: 0, padding: '12px 24px', borderRadius: 999, cursor: 'pointer' }}>Try again</button>
          </div>
        </main>
      </body>
    </html>
  )
}
