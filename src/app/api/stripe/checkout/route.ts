import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { serviceClient } from '@/lib/supabase/service'
import { stripe, priceIdFor, siteUrl, trialDays } from '@/lib/stripe'

export async function POST(req: Request) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Please sign in.' }, { status: 401 })

  const { interval } = await req.json().catch(() => ({ interval: 'month' }))
  const iv = interval === 'year' ? 'year' : 'month'
  try {
    const svc = serviceClient()
    // Already subscribed? Send them to manage it instead of creating a second subscription.
    const { data: live } = await svc.from('subscriptions').select('stripe_subscription_id').eq('user_id', user.id).in('status', ['active', 'trialing', 'past_due']).limit(1)
    if (live?.length) return NextResponse.json({ error: 'You already have an active plan. Use Manage billing.' }, { status: 400 })

    let { data: bc } = await svc.from('billing_customers').select('stripe_customer_id').eq('user_id', user.id).maybeSingle()
    if (!bc) {
      const c = await stripe().customers.create({ email: user.email || undefined, metadata: { user_id: user.id } })
      await svc.from('billing_customers').insert({ user_id: user.id, stripe_customer_id: c.id })
      bc = { stripe_customer_id: c.id }
    }
    const days = trialDays()
    const session = await stripe().checkout.sessions.create({
      mode: 'subscription',
      customer: bc.stripe_customer_id,
      line_items: [{ price: priceIdFor(iv), quantity: 1 }],
      client_reference_id: user.id,
      allow_promotion_codes: true,
      // Clear renewal wording shown on the Stripe page (California automatic-renewal rules).
      custom_text: { submit: { message: 'Your plan renews automatically each ' + iv + ' until you cancel. You can cancel any time in Settings, Manage billing.' } },
      subscription_data: { metadata: { user_id: user.id, kind: 'plus' }, ...(days > 0 ? { trial_period_days: days } : {}) },
      success_url: siteUrl() + '/dashboard/settings?billing=success',
      cancel_url: siteUrl() + '/dashboard/settings?billing=cancelled',
    })
    return NextResponse.json({ url: session.url })
  } catch (e: any) {
    console.error('checkout', e?.message)
    return NextResponse.json({ error: 'Could not start checkout. Please try again.' }, { status: 500 })
  }
}
