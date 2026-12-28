import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/lib/supabase/service'
import { stripe, siteUrl } from '@/lib/stripe'

// Opens Stripe's own page where people update a card, see invoices and cancel in one click.
export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })
  try {
    const { data: bc } = await serviceClient().from('billing_customers').select('stripe_customer_id').eq('user_id', user.id).maybeSingle()
    if (!bc) return NextResponse.json({ error: 'No billing account yet.' }, { status: 404 })
    const s = await stripe().billingPortal.sessions.create({ customer: bc.stripe_customer_id, return_url: siteUrl() + '/dashboard/settings' })
    return NextResponse.json({ url: s.url })
  } catch (e: any) {
    console.error('portal', e?.message)
    return NextResponse.json({ error: 'Could not open billing. Please try again.' }, { status: 500 })
  }
}
