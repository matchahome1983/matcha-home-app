import { requireAdmin } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import LeadRow from './lead-row'

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ kind?: string }> }) {
  await requireAdmin()
  const { kind } = await searchParams
  const supabase = await createClient()
  let q = supabase.from('leads').select('*').order('created_at', { ascending: false }).limit(200)
  if (kind === 'family' || kind === 'pro' || kind === 'contact') q = q.eq('kind', kind)
  const { data: leads, error } = await q
  const tab = (k: string | undefined, label: string) => (
    <a key={label} href={k ? `?kind=${k}` : '?'} className={`px-4 py-1.5 rounded-full text-sm border ${kind === k ? 'bg-matcha text-matcha-foreground border-matcha' : 'bg-surface border-line'}`}>{label}</a>
  )
  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl sm:text-4xl font-semibold">Leads</h1><p className="text-muted mt-1">People who left their details on the website.</p></div>
      <div className="flex gap-2 flex-wrap">{tab(undefined, 'All')}{tab('family', 'Families')}{tab('pro', 'Pros')}{tab('contact', 'Questions')}</div>
      {error && <p className="text-sm text-red-600">Could not load: {error.message}. Run database/v6.sql first.</p>}
      <ul className="space-y-3">{(leads || []).map((l: any) => <LeadRow key={l.id} lead={l} />)}</ul>
      {!error && !leads?.length && <p className="text-muted text-sm">No leads yet.</p>}
    </div>
  )
}
