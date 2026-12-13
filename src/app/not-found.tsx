import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center p-6 text-center">
      <div className="max-w-md">
        <p className="text-sm font-semibold text-matcha mb-2">404</p>
        <h1 className="text-3xl font-semibold mb-2">We couldn’t find that page</h1>
        <p className="text-muted mb-6">The link may be old, or the page may have moved.</p>
        <Link href="/dashboard" className="bg-matcha text-matcha-foreground font-semibold px-6 py-3 rounded-full inline-block">Go to your dashboard</Link>
      </div>
    </main>
  )
}
