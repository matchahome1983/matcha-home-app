import { NextResponse } from 'next/server'
import { serviceClient } from '@/lib/supabase/service'

export const dynamic = 'force-dynamic'

// For a free uptime monitor (UptimeRobot, Better Stack): point it at /api/health.
// Returns 200 when the site and database both answer, 503 when they do not. No private details are shown.
export async function GET() {
  const t0 = Date.now()
  try {
    const { error } = await serviceClient().from('profiles').select('id', { head: true, count: 'estimated' }).limit(1)
    if (error) throw error
    return NextResponse.json({ ok: true, db: 'up', ms: Date.now() - t0 }, { headers: { 'Cache-Control': 'no-store' } })
  } catch {
    return NextResponse.json({ ok: false, db: 'down' }, { status: 503, headers: { 'Cache-Control': 'no-store' } })
  }
}
