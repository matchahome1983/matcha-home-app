// One icon per service, keyed by the service slug (matches src/lib/verticals/home.ts). Stroke icons that follow the text color.
const P: Record<string, React.ReactNode> = {
  childcare: <><circle cx="12" cy="12" r="9" /><path d="M8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01" /></>,
  parent_support: <><circle cx="9" cy="8" r="3" /><path d="M3 20v-1a5 5 0 0 1 5-5h2a5 5 0 0 1 5 5v1M17 5a3 3 0 0 1 0 6M21 20v-1a4 4 0 0 0-3-3.9" /></>,
  party_help: <><rect x="3" y="8" width="18" height="4" /><path d="M12 8v13M5 12v9h14v-9M12 8c-2-4-6-3-5 0 .5 1.5 3 1 5 0zM12 8c2-4 6-3 5 0-.5 1.5-3 1-5 0z" /></>,
  house_refresh: <><path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-6h4v6" /></>,
  laundry_dishes: <><rect x="4" y="2" width="16" height="20" rx="2" /><circle cx="12" cy="14" r="5" /><path d="M8 6h.01M12 6h.01" /></>,
  meal_prep: <><path d="M7 3v8a2 2 0 0 0 2 2v8M5 3v6M9 3v6M17 21V3c-2.5 1-4 4-4 8h4" /></>,
  errands: <><path d="M5 8h14l-1 12H6L5 8zM9 8V6a3 3 0 0 1 6 0v2" /></>,
  pet_sitting: <><circle cx="7" cy="10" r="1.6" /><circle cx="11" cy="6.5" r="1.6" /><circle cx="16" cy="7.5" r="1.6" /><circle cx="18.5" cy="12" r="1.6" /><path d="M12 12c-3 0-6 3-6 6 0 2 2 2 4 1.5 1.3-.4 2.7-.4 4 0 2 .5 4 .5 4-1.5 0-3-3-6-6-6z" /></>,
  dog_walking: <><circle cx="6" cy="19" r="2" /><circle cx="18" cy="5" r="2" /><path d="M8 19h6a3 3 0 0 0 0-6h-4a3 3 0 0 1 0-6h6" /></>,
  pet_waste_cleanup: <><path d="M14 3l7 7M10 7l7 7-5 5a2 2 0 0 1-3 0l-4-4a2 2 0 0 1 0-3l5-5z" /></>,
  house_sitting: <><circle cx="8" cy="15" r="4" /><path d="M11 12l9-9M16 7l3 3M14 9l2 2" /></>,
  overnight_care: <><path d="M20 14.5A8 8 0 1 1 9.5 4 6.5 6.5 0 0 0 20 14.5z" /></>,
  trash_can_service: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></>,
}
export function ServiceIcon({ slug, size = 22, className = '' }: { slug: string; size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={className}>
      {P[slug] ?? <circle cx="12" cy="12" r="9" />}
    </svg>
  )
}
// Matches a service by its display name when you only have a label (older rows). Falls back to the generic icon.
export function slugFromLabel(label: string): string {
  const t = label.toLowerCase()
  const map: [string, string][] = [['parent', 'parent_support'], ['child', 'childcare'], ['babysit', 'childcare'], ['party', 'party_help'], ['refresh', 'house_refresh'], ['clean', 'house_refresh'], ['laundry', 'laundry_dishes'], ['dish', 'laundry_dishes'], ['meal', 'meal_prep'], ['errand', 'errands'], ['walk', 'dog_walking'], ['waste', 'pet_waste_cleanup'], ['doo', 'pet_waste_cleanup'], ['pet', 'pet_sitting'], ['house sit', 'house_sitting'], ['overnight', 'overnight_care'], ['trash', 'trash_can_service']]
  return map.find(([k]) => t.includes(k))?.[1] ?? ''
}
