import { NextResponse } from 'next/server'
import type Stripe from 'stripe'
import { stripe } from '@/lib/stripe'
import { serviceClient } from '@/lib/supabase/service'

export const runtime = 'nodejs'

async function sync(sub: Stripe.Subscription) {
  const svc = serviceClient()
  const userId = (sub.metadata?.user_id as string) || null
  let uid = userId
  if (!uid) {
    const { data } = await svc.from('billing_customers').select('user_id').eq('stripe_customer_id', String(sub.customer)).maybeSingle()
    uid = data?.user_id ?? null
  }
  if (!uid) { console.error('webhook: no user for subscription', sub.id); return }
  const item = sub.items.data[0]
  const periodEnd = (item as any)?.current_period_end ?? (sub as any).current_period_end
  const ts = (n?: number | null) => (n ? new Date(n * 1000).toISOString() : null)
  await svc.from('subscriptions').upsert({
    stripe_subscription_id: sub.id, user_id: uid, kind: (sub.metadata?.kind as string) || 'plus', status: sub.status,
    billing_interval: item?.price?.recurring?.interval ?? null, amount_cents: item?.price?.unit_amount ?? null,
    current_period_end: ts(periodEnd), cancel_at_period_end: !!sub.cancel_at_period_end, trial_end: ts(sub.trial_end),
    canceled_at: ts(sub.canceled_at), updated_at: new Date().toISOString(),
  }, { onConflict: 'stripe_subscription_id' })

  // Unlock or lock the Plus features. Only touch the plan when this subscription is the Plus one.
  if (((sub.metadata?.kind as string) || 'plus') === 'plus') {
    const on = ['active', 'trialing', 'past_due'].includes(sub.status)   // past_due keeps access while Stripe retries the card
    await svc.from('profiles').update({ plan: on ? 'plus' : 'lite' }).eq('id', uid)
  }
}

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET
  const sig = req.headers.get('stripe-signature')
  if (!secret || !sig) return NextResponse.json({ error: 'Not configured' }, { status: 400 })
  const body = await req.text()           // must be the raw text for the signature check
  let event: Stripe.Event
  try { event = stripe().webhooks.constructEvent(body, sig, secret) }
  catch { return NextResponse.json({ error: 'Bad signature' }, { status: 400 }) }

  const svc = serviceClient()
  const seen = await svc.from('stripe_events').insert({ id: event.id, type: event.type })
  if (seen.error) {
    if ((seen.error as any).code === '23505') return NextResponse.json({ ok: true, duplicate: true })   // already handled
    console.error('webhook log', seen.error.message)
  }
  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
      case 'customer.subscription.deleted':
        await sync(event.data.object as Stripe.Subscription); break
      case 'checkout.session.completed': {
        const s = event.data.object as Stripe.Checkout.Session
        if (s.subscription) await sync(await stripe().subscriptions.retrieve(String(s.subscription)))
        if (s.metadata?.type === 'spotlight' && s.payment_status === 'paid' && s.metadata.pro_id) {
          const days = s.metadata.days === '30' ? 30 : 7
          const now = new Date()
          // Stack after any spotlight still running, so buying twice never wastes days.
          const { data: last } = await svc.from('spotlights').select('ends_at').eq('pro_id', s.metadata.pro_id).order('ends_at', { ascending: false }).limit(1)
          const start = last?.[0] && new Date(last[0].ends_at) > now ? new Date(last[0].ends_at) : now
          const end = new Date(start.getTime() + days * 86400000)
          const { error: spErr } = await svc.from('spotlights').insert({ pro_id: s.metadata.pro_id, starts_at: start.toISOString(), ends_at: end.toISOString(), source: 'paid', stripe_session_id: s.id, amount_cents: s.amount_total })
          if (spErr && spErr.code !== '23505') throw spErr
          await svc.from('notifications').insert({ user_id: s.metadata.pro_id, title: 'Your Spotlight is live', body: `You are shown first to families for ${days} days.`, link: '/dashboard/spotlight' })
        }
        break
      }
      case 'invoice.payment_failed': {
        const inv = event.data.object as Stripe.Invoice
        const { data } = await svc.from('billing_customers').select('user_id').eq('stripe_customer_id', String(inv.customer)).maybeSingle()
        if (data) await svc.from('notifications').insert({ user_id: data.user_id, title: 'Payment did not go through',
          body: 'We could not charge your card for Matcha Home Plus. Please update it in Settings, Manage billing.', link: '/dashboard/settings' })
        break
      }
    }
  } catch (e: any) {
    console.error('webhook handler', event.type, e?.message)
    await svc.from('stripe_events').delete().eq('id', event.id)   // let Stripe retry
    return NextResponse.json({ error: 'Handler failed' }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
