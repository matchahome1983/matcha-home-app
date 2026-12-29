import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/lib/supabase/service'

export const runtime = 'nodejs'
let windowStart = Date.now(), count = 0

// Receives browser errors. Capped so nobody can fill the table: 120 per 5 minutes, small fields only.
export async function POST(req: Request) {
  const now = Date.now()
  if (now - windowStart > 300000) { windowStart = now; count = 0 }
  if (++count > 120) return NextResponse.json({ ok: true })
  const text = await req.text()
  if (text.length > 6000) return NextResponse.json({ ok: true })
  let b: any; try { b = JSON.parse(text) } catch { return NextResponse.json({ ok: true }) }
  if (typeof b?.message !== 'string' || !b.message) return NextResponse.json({ ok: true })
  let uid: string | null = null
  try { const { data: { user } } = await (await createClient()).auth.getUser(); uid = user?.id ?? null } catch {}
  await serviceClient().from('app_errors').insert({
    source: 'client', message: b.message.slice(0, 500), stack: typeof b.stack === 'string' ? b.stack.slice(0, 2000) : null,
    url: typeof b.url === 'string' ? b.url.slice(0, 300) : null, user_id: uid, user_agent: (req.headers.get('user-agent') || '').slice(0, 200),
  })
  return NextResponse.json({ ok: true })
}
