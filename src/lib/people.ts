// Safe lookups of other people. Pros come from the pro_public view (no email, phone, address or exact location).
// Names of families you deal with come from public_names (first name and last initial).
export type Person = { id: string; full_name: string | null; avatar_url: string | null; role: string | null }

export async function getPeople(supabase: any, ids: (string | null | undefined)[]): Promise<Record<string, Person>> {
  const list = [...new Set(ids.filter((x): x is string => !!x))]
  if (!list.length) return {}
  const { data, error } = await supabase.rpc('public_names', { p_ids: list })
  if (error) { console.error('public_names failed (run v6-security-4.sql):', error.message); return {} }
  return Object.fromEntries((data || []).map((p: Person) => [p.id, p]))
}
