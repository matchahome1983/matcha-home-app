import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { serviceClient } from '@/lib/supabase/service'

export const runtime = 'nodejs'

// Supabase Database Webhook: table "notifications", event INSERT, header x-webhook-secret = PUSH_WEBHOOK_SECRET.
export async function POST(req: Request) {
  const want = process.env.PUSH_WEBHOOK_SECRET || ''
  const got = req.headers.get('x-webhook-secret') || ''
  const a = Buffer.from(want), b = Buffer.from(got)
  if (want.length < 16 || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Not allowed' }, { status: 401 })

  // Works whichever way the package is bundled (default export or named exports).
  // @ts-ignore  (the package ships without type files; this keeps the build working with or without @types/web-push)
  const mod: any = await import('web-push')
  const webpush: any = mod.default ?? mod
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY
  if (!pub || !priv) return NextResponse.json({ ok: true, skipped: 'push keys not set' })
  webpush.setVapidDetails(process.env.VAPID_SUBJECT || 'mailto:support@matchahome.com', pub, priv)

  const body = await req.json().catch(() => null)
  const n = body?.record
  if (!n?.user_id || !n?.title) return NextResponse.json({ ok: true, skipped: 'no record' })

  const svc = serviceClient()
  const { data: prefs } = await svc.from('notification_prefs').select('push_enabled').eq('user_id', n.user_id).maybeSingle()
  if (prefs && prefs.push_enabled === false) return NextResponse.json({ ok: true, skipped: 'push off' })
  const { data: subs } = await svc.from('push_subscriptions').select('id, endpoint, p256dh, auth').eq('user_id', n.user_id).limit(10)
  const link = typeof n.link === 'string' && n.link.startsWith('/') ? n.link : '/dashboard/notifications'
  const payload = JSON.stringify({ title: String(n.title).slice(0, 80), body: String(n.body || '').slice(0, 160), link, tag: n.id ? String(n.id) : undefined })

  let sent = 0
  for (const s of subs || []) {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload, { TTL: 3600 }); sent++ }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await svc.from('push_subscriptions').delete().eq('id', s.id) }
  }
  return NextResponse.json({ ok: true, sent })
}
