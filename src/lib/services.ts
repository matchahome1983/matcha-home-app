// The one list of services. Add or rename here.
export const SERVICES = [
  'Childcare', 'Parent Support', 'House Refresh', 'Laundry & Dishes', 'Simple Meal Prep', 'Errands', 'Party Help',
  'Pet Sitting', 'Dog Walking', 'Doo-Doo Duty', 'Trash Can Service', 'House Sitting', 'Overnight Care',
]

// Price boxes shown for each service.
export const rateFields = (s: string) =>
  s === 'Doo-Doo Duty' ? ['Small', 'Medium', 'Large', 'Extra Large', 'Extra areas (flat)', 'One-time cleanup']
  : s === 'Trash Can Service' ? ['Per bin']
  : s === 'House Sitting' ? ['Per hour', 'Per night']
  : s === 'Overnight Care' ? ['Per night']
  : ['Per hour']

// Friendly names shown to people. Saved data keeps the original names, so nothing breaks.
const DISPLAY: Record<string, string> = { 'Doo-Doo Duty': 'Pet Waste Cleanup' }
export const displayName = (s: string) => DISPLAY[s] || s
