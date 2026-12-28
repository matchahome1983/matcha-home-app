import Stripe from 'stripe'

let client: Stripe | null = null
export function stripe() {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY
    if (!key) throw new Error('Missing STRIPE_SECRET_KEY')
    client = new Stripe(key)
  }
  return client
}

// Create these two prices in Stripe (Product catalog), then put their IDs in Vercel. Display prices live in lib/plans.ts.
export function priceIdFor(interval: 'month' | 'year') {
  const id = interval === 'year' ? process.env.STRIPE_PRICE_PLUS_YEARLY : process.env.STRIPE_PRICE_PLUS_MONTHLY
  if (!id) throw new Error('Missing Stripe price id for ' + interval)
  return id
}

export const siteUrl = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'
// Free days before the first charge. Set STRIPE_TRIAL_DAYS=0 for none.
export const trialDays = () => Math.max(0, parseInt(process.env.STRIPE_TRIAL_DAYS || '0', 10) || 0)
