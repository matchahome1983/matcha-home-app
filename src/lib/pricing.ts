// Suggestions only: Pros set their own rates. Checked December 2026.
// "local" = informed by Roseville / Granite Bay listings. "estimate" = judgment, no local data found.
const S: Record<string, string> = {
  'Childcare': '$22–30 (local)', 'Parent Support': '$23–30 (local)', 'House Refresh': '$25–32 (local)',
  'Pet Sitting': '$17–22 (local)', 'Laundry & Dishes': '$22–28 (estimate)', 'Simple Meal Prep': '$22–30 (estimate)',
  'Errands': '$22–28 (estimate)', 'Party Help': '$25–35 (estimate)', 'Dog Walking': '$18–25 (estimate)', 'Overnight Care': '$150–250 (estimate)',
  'Trash Can Service|Per bin': '$5–10 (estimate)', 'House Sitting|Per hour': '$18–22 (estimate)', 'House Sitting|Per night': '$60–90 (estimate)',
  'Doo-Doo Duty|Small': '$12–18 per visit (estimate)', 'Doo-Doo Duty|Medium': '$15–22 per visit (estimate)', 'Doo-Doo Duty|Large': '$18–28 per visit (estimate)',
  'Doo-Doo Duty|Extra Large': '$25–35 per visit (estimate)', 'Doo-Doo Duty|Extra areas (flat)': '$3–8 (estimate)', 'Doo-Doo Duty|One-time cleanup': '$50–95 (Sacramento listings)',
}
export const suggestion = (service: string, field: string) => S[`${service}|${field}`] || S[service] || ''
