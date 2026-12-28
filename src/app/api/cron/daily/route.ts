import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { serviceClient } from '@/lib/supabase/service'
import { sendMail, nurtureEmail } from '@/lib/mail'

export const runtime = 'nodejs'

// Vercel runs this once a day (see vercel.json). Vercel sends: Authorization: Bearer <CRON_SECRET>.
// It sends one follow-up email to website leads who said yes to emails and have not signed up after 3 days.
export async function GET(req: Request) {
  const want = 'Bearer ' + (process.env.CRON_SECRET || '')
  const got = req.headers.get('authorization') || ''
  const a = Buffer.from(want), b = Buffer.from(got)
  if ((process.env.CRON_SECRET || '').length < 16 || a.length !== b.length || !timingSafeEqual(a, b)) return NextResponse.json({ error: 'Not allowed' }, { status: 401 })

  const svc = serviceClient()
  const from = new Date(Date.now() - 10 * 86400000).toISOString(), to = new Date(Date.now() - 3 * 86400000).toISOString()
  const { data: leads } = await svc.from('leads').select('id, kind, name, email').eq('consent', true).in('kind', ['family', 'pro']).eq('status', 'new')
    .is('nurture_sent_at', null).not('welcome_sent_at', 'is', null).gte('created_at', from).lte('created_at', to).limit(60)
  let sent = 0
  for (const l of leads || []) {
    const { data: out } = await svc.from('marketing_optouts').select('email').eq('email', l.email.toLowerCase()).maybeSingle()
    if (out) { await svc.from('leads').update({ nurture_sent_at: new Date().toISOString() }).eq('id', l.id); continue }
    const m = nurtureEmail(l.kind, l.name)
    if (await sendMail({ to: l.email, subject: m.subject, text: m.text, marketing: true })) { sent++; await svc.from('leads').update({ nurture_sent_at: new Date().toISOString() }).eq('id', l.id) }
  }
  return NextResponse.json({ nurtureSent: sent })
}
