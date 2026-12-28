// CORE TYPES. The booking engine only knows about these shapes, never about a specific business.
export type VerificationKind = 'id' | 'background' | 'livescan' | 'license' | 'insurance'

export type ServiceDef = {
  slug: string                // stored in the database, never change after launch
  label: string               // shown to people
  group: string               // card group on the site and in search
  summary: string
  examples: string[]          // tap/hover examples
  pricing: 'hourly' | 'flat' | 'per_item'
  unit?: string               // e.g. 'bin'
  durationMinutes: { min: number; step: number; default: number }
  requires: VerificationKind[] // in addition to the vertical's baseline
  nonMedical?: boolean
  note?: string               // extra line, e.g. the playful pet waste line
}

export type ProFieldDef = {   // extra profile fields for this vertical
  key: string; label: string; type: 'text' | 'number' | 'select' | 'multi' | 'boolean'
  options?: string[]; required?: boolean
}

export type VerticalConfig = {
  id: string                  // 'home', 'barber', 'groom', 'yard'
  brand: { name: string; tagline: string; domain: string; primaryColor: string }
  region: { cities: string[]; timezone: string }
  baselineVerification: VerificationKind[] // every Pro in this vertical
  services: ServiceDef[]
  proFields: ProFieldDef[]
  booking: { bufferMinutes: number; horizonDays: number; slotStepMinutes: number; freeCancelHours: number }
  fees: { instantBookPercent: number; plusMonthly: number; plusYearly: number }
  addressRule: 'share_after_confirm' | 'shop_location' // barbers at a shop vs. in-home
  dontDo: string[]            // the "What Pros do not do" line
  bundles: { name: string; services: string[] }[]
}
