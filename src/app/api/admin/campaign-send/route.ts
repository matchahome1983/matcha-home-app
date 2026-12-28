import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/lib/supabase/service'
import { unsubLink } from '@/lib/unsub'

export const runtime = 'nodejs'
const BATCH = 40   // per click, so a single request stays well inside Vercel's time limit
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Sign in first.' }, { status: 401 })
  const { data: me } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  if (me?.role !== 'admin') return NextResponse.json({ error: 'Not allowed.' }, { status: 403 })

  const { id } = await req.json().catch(() => ({}))
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM, address = process.env.MAIL_ADDRESS
  if (!id) return NextResponse.json({ error: 'Missing campaign.' }, { status: 400 })
  if (!key || !from || !address) return NextResponse.json({ error: 'Set RESEND_API_KEY, MAIL_FROM and MAIL_ADDRESS (your mailing address) in Vercel first.' }, { status: 500 })

  // Builds the recipient list on the first call (skipping unsubscribes), then returns how many are waiting.
  const q = await supabase.rpc('admin_campaign_queue', { p_id: id })
  if (q.error) return NextResponse.json({ error: q.error.message }, { status: 400 })

  const svc = serviceClient()
  const { data: c } = await svc.from('campaigns').select('subject, body').eq('id', id).single()
  const { data: batch } = await svc.from('campaign_sends').select('email, full_name').eq('campaign_id', id).eq('status', 'pending').limit(BATCH)
  let sent = 0, failed = 0
  for (const r of batch || []) {
    const { data: out } = await svc.from('marketing_optouts').select('email').eq('email', r.email).maybeSingle()
    if (out) { await svc.from('campaign_sends').update({ status: 'skipped' }).match({ campaign_id: id, email: r.email }); continue }
    const first = (r.full_name || '').split(' ')[0] || 'there'
    const text = String(c!.body).replace(/\{\{\s*first_name\s*\}\}/g, first)
    const link = unsubLink(r.email)
    const html = '<div style="font-family:system-ui,sans-serif;line-height:1.6;max-width:36rem">' +
      text.split(/\n{2,}/).map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') +
      `<hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">Matcha Home, ${esc(address)}<br><a href="${link}">Unsubscribe</a></p></div>`
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: r.email, subject: c!.subject, html, text: text + `\n\n--\nMatcha Home, ${address}\nUnsubscribe: ${link}`,
        headers: { 'List-Unsubscribe': `<${link}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } }),
    })
    if (res.ok) { sent++; await svc.from('campaign_sends').update({ status: 'sent', sent_at: new Date().toISOString() }).match({ campaign_id: id, email: r.email }) }
    else { failed++; await svc.from('campaign_sends').update({ status: 'failed', error: (await res.text()).slice(0, 200) }).match({ campaign_id: id, email: r.email }) }
  }
  const { count } = await svc.from('campaign_sends').select('*', { count: 'exact', head: true }).eq('campaign_id', id).eq('status', 'pending')
  if (!count) await svc.from('campaigns').update({ status: 'sent', sent_at: new Date().toISOString() }).eq('id', id)
  return NextResponse.json({ sent, failed, remaining: count || 0 })
}
