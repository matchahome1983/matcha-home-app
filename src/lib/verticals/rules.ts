import type { ServiceDef, VerificationKind, VerticalConfig } from './types'
// RULES: pure functions, no database. The SQL layer must enforce the same thing (see README).
export function service(v: VerticalConfig, slug: string): ServiceDef {
  const s = v.services.find((x) => x.slug === slug); if (!s) throw new Error(`Unknown service ${slug}`); return s
}
export function requiredFor(v: VerticalConfig, slugs: string[]): VerificationKind[] {
  const set = new Set<VerificationKind>(v.baselineVerification)
  slugs.forEach((s) => service(v, s).requires.forEach((k) => set.add(k)))
  return [...set]
}
/** Can the Pro go live at all? Baseline items only. */
export function canGoLive(v: VerticalConfig, approved: VerificationKind[]) {
  return v.baselineVerification.every((k) => approved.includes(k))
}
/** Which of the Pro's chosen services may appear on their profile right now? */
export function visibleServices(v: VerticalConfig, chosen: string[], approved: VerificationKind[]) {
  if (!canGoLive(v, approved)) return []
  return chosen.filter((s) => service(v, s).requires.every((k) => approved.includes(k)))
}
export function groups(v: VerticalConfig) {
  const m = new Map<string, ServiceDef[]>(); v.services.forEach((s) => m.set(s.group, [...(m.get(s.group) || []), s])); return [...m]
}
export function instantBookFee(v: VerticalConfig, amountCents: number) { return Math.round((amountCents * v.fees.instantBookPercent) / 100) }
