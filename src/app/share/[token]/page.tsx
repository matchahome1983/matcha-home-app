import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'

export const metadata: Metadata = { title: 'Shared visit', robots: { index: false, follow: false } }
export const dynamic = 'force-dynamic'
const STEPS = ['Requested', 'Confirmed', 'On the way', 'Arrived', 'Finished']
const fmt = (s: string) => new Date(s).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })

// Public page for a trusted contact. It shows the Pro's first name, the time, and progress. Never an address.
export default async function SharedVisit({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const supabase = await createClient()
  const { data } = await supabase.rpc('get_shared_booking', { p_token: token })
  const v = Array.isArray(data) ? data[0] : data
  return (
    <main className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-surface border border-line rounded-3xl p-7">
        <p className="text-sm font-semibold text-matcha mb-1">Matcha Home</p>
        {!v ? (
          <><h1 className="text-2xl font-semibold">This link is not available</h1><p className="text-muted mt-2">It may have expired. Ask the person who shared it for a new link.</p></>
        ) : (
          <>
            <h1 className="text-2xl font-semibold">{v.pro_first_name} is visiting</h1>
            <p className="text-muted mt-1">{fmt(v.start_time)}{v.end_time ? ` to ${new Date(v.end_time).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles' })}` : ''}</p>
            {['cancelled', 'declined', 'expired'].includes(v.status) ? <p className="mt-5 font-semibold">This booking was {v.status}.</p> : (
              <ol className="mt-6 space-y-3" aria-label="Progress">
                {STEPS.map((s, i) => { const on = i <= v.step; return <li key={s} className="flex items-center gap-3"><span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${on ? 'bg-matcha text-matcha-foreground' : 'bg-surface-subtle text-muted'}`}>{on ? '✓' : i + 1}</span><span className={on ? 'font-semibold' : 'text-muted'}>{s}</span></li> })}
              </ol>
            )}
            <p className="text-xs text-muted mt-6">Shared with you by a Matcha Home member. The address is never shown here. If you are worried about someone’s safety, call 911.</p>
          </>
        )}
      </div>
    </main>
  )
}
