import { verifyEmail } from '@/lib/unsub'
import { serviceClient } from '@/lib/supabase/service'

export const runtime = 'nodejs'
const page = (msg: string, status = 200) =>
  new Response(`<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Matcha Home</title><body style="font-family:system-ui;max-width:32rem;margin:15vh auto;padding:0 1.25rem;line-height:1.6"><h1 style="font-size:1.4rem">${msg}</h1><p>Questions? Reply to any of our emails.</p></body>`, { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } })

async function handle(email: string, token: string) {
  if (!email || !token || !verifyEmail(email, token)) return page('That link is not valid.', 400)
  await serviceClient().from('marketing_optouts').upsert({ email: email.toLowerCase() }, { onConflict: 'email' })
  return page('You are unsubscribed. You will not get marketing emails from Matcha Home. Booking and safety messages still come through.')
}
export async function GET(req: Request) { const u = new URL(req.url); return handle(u.searchParams.get('e') || '', u.searchParams.get('t') || '') }
// One-click unsubscribe from Gmail and Apple Mail (List-Unsubscribe-Post) sends a POST to the same address.
export async function POST(req: Request) { const u = new URL(req.url); return handle(u.searchParams.get('e') || '', u.searchParams.get('t') || '') }
