import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Saves (or removes) this device's push address for the signed-in person.
export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const b = await req.json().catch(() => null)
  const sub = b?.subscription
  if (b?.remove && typeof b.endpoint === 'string') {
    await supabase.from('push_subscriptions').delete().eq('endpoint', b.endpoint).eq('user_id', user.id)
    return NextResponse.json({ ok: true })
  }
  if (!sub?.endpoint || !sub?.keys?.p256dh || !sub?.keys?.auth || !/^https:\/\//.test(sub.endpoint) || sub.endpoint.length > 700)
    return NextResponse.json({ error: 'Bad subscription.' }, { status: 400 })
  const { error } = await supabase.from('push_subscriptions').upsert({ user_id: user.id, endpoint: sub.endpoint, p256dh: sub.keys.p256dh, auth: sub.keys.auth }, { onConflict: 'endpoint' })
  if (error) return NextResponse.json({ error: 'Could not save.' }, { status: 500 })
  return NextResponse.json({ ok: true })
}
