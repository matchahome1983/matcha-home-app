// One place for plan prices and perks. Change them here and nowhere else.
export const PLUS_PRICE_MONTHLY = 19
export const PLUS_PRICE_YEARLY = 149
export const REFERRAL_REWARD_DAYS = 30

export const PLAN_FEATURES = {
  lite: ['Search Pros', 'Message Pros you book', 'Book help', 'Save to Your Circle'],
  plus: ['Everything in Lite', 'Message any Pro before booking', 'See Available Now Pros', 'Instant Book', 'Priority support'],
}

// Same rule your Pro page already uses: a Plus plan, or an active free trial.
export function hasPlus(p: { plan?: string | null; trial_ends_at?: string | null } | null | undefined) {
  return !!p && (p.plan === 'plus' || (!!p.trial_ends_at && new Date(p.trial_ends_at) > new Date()))
}

export function isPaused(p: { paused_at?: string | null; resume_on?: string | null } | null | undefined) {
  return !!p?.paused_at && (!p.resume_on || new Date(p.resume_on + 'T23:59:59') > new Date())
}

// Hidden from search and booking: deactivated or paused.
export function isHidden(p: any) {
  return !!p?.deactivated || isPaused(p)
}
