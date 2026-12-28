import type { VerticalConfig } from './types'
// EXAMPLE of spinning up a new brand with configuration only. Not live; edit before use.
export const barber: VerticalConfig = {
  id: 'barber',
  brand: { name: 'Matcha Barber', tagline: 'Mobile and chair-rental barbers, booked in a minute', domain: 'example.com', primaryColor: '#1f3a5f' },
  region: { cities: ['Granite Bay', 'Roseville'], timezone: 'America/Los_Angeles' },
  baselineVerification: ['id', 'license'],   // state barber license instead of LiveScan
  booking: { bufferMinutes: 10, horizonDays: 45, slotStepMinutes: 15, freeCancelHours: 12 },
  fees: { instantBookPercent: 10, plusMonthly: 9, plusYearly: 79 },
  addressRule: 'share_after_confirm',
  dontDo: ['Chemical treatments without a license'],
  proFields: [{ key: 'license_number', label: 'State license number', type: 'text', required: true }, { key: 'mobile', label: 'Travels to clients', type: 'boolean' }],
  services: [
    { slug: 'haircut', label: 'Haircut', group: 'Hair', summary: 'Cut and style', pricing: 'flat', durationMinutes: { min: 30, step: 15, default: 30 }, requires: [], examples: ['Fade', 'Scissor cut', 'Kids cut'] },
    { slug: 'beard_trim', label: 'Beard trim', group: 'Hair', summary: 'Shape and line up', pricing: 'flat', durationMinutes: { min: 15, step: 15, default: 15 }, requires: [], examples: ['Line up', 'Hot towel'] },
  ],
  bundles: [{ name: 'Cut and trim', services: ['haircut', 'beard_trim'] }],
}
