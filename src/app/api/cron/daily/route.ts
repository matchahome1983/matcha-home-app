import { NextResponse } from 'next/server'
import { timingSafeEqual } from 'crypto'
import { serviceClient } from '@/lib/supabase/service'
import { sendMail, nurtureEmail, mailReady } from '@/lib/mail'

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
  let digest = 'skipped'
  try { digest = await ownerDigest(svc) } catch { digest = 'error' }
  return NextResponse.json({ nurtureSent: sent, digest })
}

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'
const hoursAgo = (t: string | null) => t ? (Date.now() - new Date(t).getTime()) / 3600000 : Infinity

// Emails the owner only when something needs a person, plus a short summary every Monday. Needs ADMIN_EMAIL.
async function ownerDigest(svc: ReturnType<typeof serviceClient>): Promise<string> {
  const to = process.env.ADMIN_EMAIL
  if (!to || !mailReady()) return 'not configured'
  const { data: h, error } = await svc.rpc('health_snapshot')
  if (error || !h) return 'no snapshot'
  const todo: string[] = []
  if (h.pending_pros > 0) todo.push(`${h.pending_pros} Pro${h.pending_pros > 1 ? 's' : ''} waiting for approval`)
  if (h.open_reports > 0) todo.push(`${h.open_reports} open safety or conduct report${h.open_reports > 1 ? 's' : ''}`)
  if (h.requests_waiting_24h > 0) todo.push(`${h.requests_waiting_24h} booking request${h.requests_waiting_24h > 1 ? 's' : ''} unanswered for over a day (the system will close them at 72 hours)`)
  if (h.visits_not_closed > 0) todo.push(`${h.visits_not_closed} visit${h.visits_not_closed > 1 ? 's' : ''} never marked finished`)
  if (h.failed_sends_7d > 0) todo.push(`${h.failed_sends_7d} campaign email${h.failed_sends_7d > 1 ? 's' : ''} failed this week`)
  if (h.leads_without_welcome > 0) todo.push(`${h.leads_without_welcome} website lead${h.leads_without_welcome > 1 ? 's' : ''} never got a welcome email (check the lead-welcome webhook)`)
  if (h.errors_24h >= 5) todo.push(`${h.errors_24h} app errors in the last 24 hours`)
  const jobs: any[] = Array.isArray(h.jobs) ? h.jobs : []
  for (const j of jobs) if (j.last_status && j.last_status !== 'succeeded' && j.last_status !== 'running') todo.push(`Automatic job “${j.name}” last run failed${j.last_message ? ': ' + j.last_message : ''}`)
  const need = (name: string, maxHours: number) => { const j = jobs.find(x => x.name === name); if (!j || j.active === false || hoursAgo(j.last_run) > maxHours) todo.push(`Automatic job “${name}” has not run recently. Re-run database/v10-5.sql and v10-6.sql, and check that pg_cron is on.`) }
  if (jobs.length) { need('matcha-housekeeping', 4); need('matcha-nudges', 30) }
  const monday = new Date().getUTCDay() === 1
  if (!todo.length && !monday) return 'nothing to report'
  const summary = `Last 24 hours: ${h.bookings_24h} bookings, ${h.new_families_24h} new families, ${h.new_pros_24h} new Pros. ${h.push_devices} phones have alerts on.`
  const text = (todo.length ? `Needs you:\n\n${todo.map(t => '• ' + t).join('\n')}\n\n` : 'Everything is running on its own. Nothing needs you.\n\n') + (monday ? summary + '\n\n' : '') + `Details: ${SITE()}/dashboard/admin/health`
  const ok = await sendMail({ to, subject: todo.length ? `Matcha Home: ${todo.length} thing${todo.length > 1 ? 's' : ''} need${todo.length > 1 ? '' : 's'} you` : 'Matcha Home weekly summary', text })
  return ok ? (todo.length ? 'sent (attention)' : 'sent (weekly)') : 'send failed'
}
