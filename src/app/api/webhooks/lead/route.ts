import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { serviceClient } from '@/lib/supabase/service'
import { sendMail, welcomeEmail } from '@/lib/mail'

export const runtime = 'nodejs'

// Supabase Database Webhook: table "leads", event INSERT, header x-webhook-secret = LEAD_WEBHOOK_SECRET.
export async function POST(req: Request) {
  const want = process.env.LEAD_WEBHOOK_SECRET || ''
  const got = req.headers.get('x-webhook-secret') || ''
  const a = Buffer.from(want), b = Buffer.from(got)
  if (want.length < 16 || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Not allowed' }, { status: 401 })

  const body = await req.json().catch(() => null)
  const lead = body?.record
  if (!lead?.id || !lead?.email) return NextResponse.json({ ok: true, skipped: 'no lead' })

  const svc = serviceClient()
  const { data: row } = await svc.from('leads').select('id, kind, name, email, consent, welcome_sent_at').eq('id', lead.id).maybeSingle()
  if (!row || row.welcome_sent_at) return NextResponse.json({ ok: true, skipped: 'already handled' })
  // Marketing welcomes only go to people who ticked the box. A reply to a question is always fine.
  if (row.kind !== 'contact' && !row.consent) return NextResponse.json({ ok: true, skipped: 'no consent' })
  const { data: out } = await svc.from('marketing_optouts').select('email').eq('email', row.email.toLowerCase()).maybeSingle()
  if (out && row.kind !== 'contact') return NextResponse.json({ ok: true, skipped: 'opted out' })

  const m = welcomeEmail(row.kind, row.name)
  const ok = await sendMail({ to: row.email, subject: m.subject, text: m.text, marketing: row.kind !== 'contact' })
  if (ok) await svc.from('leads').update({ welcome_sent_at: new Date().toISOString() }).eq('id', row.id)
  return NextResponse.json({ ok })
}
