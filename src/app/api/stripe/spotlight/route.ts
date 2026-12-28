import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe, siteUrl } from '@/lib/stripe'

// Prices are decided here on the server, never taken from the browser.
const PRICES: Record<number, number> = {
  7: Number(process.env.SPOTLIGHT_7_CENTS || 1500),
  30: Number(process.env.SPOTLIGHT_30_CENTS || 4900),
}

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  const { days } = await req.json().catch(() => ({ days: 7 }))
  const d = days === 30 ? 30 : 7

  const { data: me } = await supabase.from('profiles').select('role, deactivated').eq('id', user.id).single()
  if (me?.role !== 'pro') return NextResponse.json({ error: 'Spotlight is for Pros.' }, { status: 403 })
  const { data: ready } = await supabase.rpc('pro_ready_to_go_live', { p_pro: user.id })
  if (!ready) return NextResponse.json({ error: 'Finish verification first. Spotlight is for cleared Pros.' }, { status: 400 })

  try {
    const session = await stripe().checkout.sessions.create({
      mode: 'payment',
      customer_email: user.email || undefined,
      client_reference_id: user.id,
      line_items: [{ quantity: 1, price_data: { currency: 'usd', unit_amount: PRICES[d], product_data: { name: `Matcha Home Spotlight, ${d} days`, description: 'Shown first to families in search and on the home page, labelled Sponsored.' } } }],
      metadata: { type: 'spotlight', pro_id: user.id, days: String(d) },
      success_url: siteUrl() + '/dashboard/spotlight?paid=1',
      cancel_url: siteUrl() + '/dashboard/spotlight',
    })
    return NextResponse.json({ url: session.url })
  } catch (e: any) {
    console.error('spotlight checkout', e?.message)
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 })
  }
}
