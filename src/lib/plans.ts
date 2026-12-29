// One place for plan prices and perks. Change them here and nowhere else.
export const PLUS_PRICE_MONTHLY = 19
export const PLUS_PRICE_YEARLY = 149
export const REFERRAL_REWARD_DAYS = 30

// What each plan includes. Shown on the Plus page, in Settings and anywhere we explain Plus.
export const PLAN_FEATURES = {
  lite: ['Search and book verified Pros', 'Match me and side-by-side compare', 'Message the Pros you request or book', 'Reviews, rebook and visit updates', 'Safety check-in and SOS', 'Waitlist for fully booked Pros'],
  plus: [
    'Everything in Lite, with no ads',
    'Your Circle: save the Pros you love and get them first',
    'Neighbor Circles: share trusted Pros with nearby families',
    'Message any Pro before you book',
    'See who is available now, and Instant Book (7.5% convenience fee)',
    'Priority support',
  ],
}

// Instant Book is a Plus feature, so Plus pays the 7.5% fee. (The 15% Lite figure is only used if you ever open Instant Book to Lite.)
// Families pay the Pro directly; the fee is recorded on the booking.
export const INSTANT_FEE_LITE = 15
export const INSTANT_FEE_PLUS = 7.5
export const instantFee = (plus: boolean) => (plus ? INSTANT_FEE_PLUS : INSTANT_FEE_LITE)

// Spotlight: a Pro pays to be shown first, labelled Sponsored. Prices come from Vercel settings so you can test them.
export const SPOTLIGHT_OPTIONS = [
  { days: 7, label: '7 days', cents: Number(process.env.NEXT_PUBLIC_SPOTLIGHT_7_CENTS || 1500) },
  { days: 30, label: '30 days', cents: Number(process.env.NEXT_PUBLIC_SPOTLIGHT_30_CENTS || 4900) },
]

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
