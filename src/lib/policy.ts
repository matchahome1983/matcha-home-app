// Marketplace rules shown to families and Pros. Keep in step with database/cancellation-policy.sql.
export const RECURRING_WEEKS = 4
export const INSTANT_FEE_PERCENT = 15 // Instant Book convenience fee (kept from the 3.6 file; the app imports it)
export const FREE_CANCEL_HOURS = 24 // standard jobs (2 to 8 hours). Short jobs 12h; overnight and house sitting 48h.
export const CANCEL_POLICY =
  'Cancel free up to 24 hours before a standard visit (12 hours for visits under 2 hours, 48 hours for overnight and house sitting). ' +
  'Inside that window: 25% of the booking (up to 2 hours) if more than 4 hours before, 50% (up to 3 hours) if less than 4 hours or a no-show. ' +
  'Your first late cancellation is free, and illness or emergencies can be waived. If a Pro cancels, you pay nothing. ' +
  'Fees are owed to your Pro and are not charged by Matcha Home.'
export const TIER_TEXT: Record<string, string> = {
  free: 'Free to cancel.',
  first_free: 'This is inside the free window, but your first late cancellation is free.',
  emergency: 'Marked as an emergency. No fee is due.',
  late: '25% of the booking (up to 2 hours) is owed to your Pro.',
  very_late: '50% of the booking (up to 3 hours) is owed to your Pro.',
  pro_late: 'A late cancellation by a Pro is recorded on their reliability record.',
}
