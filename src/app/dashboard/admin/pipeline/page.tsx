import { requireAdmin } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'

const STAGES: [string, string, string][] = [
  ['new', 'New', 'Signed up, no documents yet'],
  ['documents', 'Documents started', 'Some approved, more needed'],
  ['in_review', 'Waiting for you', 'Documents to review'],
  ['needs_fix', 'Needs a fix', 'A document was rejected'],
  ['live', 'Live', 'Verified and bookable'],
]
export default async function PipelinePage() {
  await requireAdmin()
  const { data, error } = await (await createClient()).rpc('admin_pro_pipeline')
  const rows: any[] = data || []
  const days = (d: string) => Math.max(0, Math.floor((Date.now() - new Date(d).getTime()) / 86400000))
  return (
    <div className="space-y-5">
      <div><h1 className="text-3xl sm:text-4xl font-semibold">Pro pipeline</h1><p className="text-muted mt-1">Where every Pro is on the way to going live. Review documents under Admin, Documents.</p></div>
      {error && <p className="text-sm text-red-600">Could not load: {error.message}. Run database/v6.sql first.</p>}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {STAGES.map(([k, label, note]) => (
          <div key={k} className="bg-surface border border-line rounded-2xl p-4"><p className="text-xs text-muted">{label}</p><p className="text-2xl font-semibold tabular-nums">{rows.filter((r) => r.stage === k).length}</p><p className="text-xs text-muted">{note}</p></div>
        ))}
      </div>
      {STAGES.filter(([k]) => k !== 'live').map(([k, label]) => {
        const list = rows.filter((r) => r.stage === k)
        if (!list.length) return null
        return (
          <section key={k}>
            <h2 className="font-semibold mb-2">{label} ({list.length})</h2>
            <ul className="space-y-2">{list.map((r) => (
              <li key={r.pro_id} className="bg-surface border border-line rounded-2xl p-3 text-sm flex flex-wrap justify-between gap-2">
                <span><b>{r.full_name || '(no name)'}</b> · <a className="underline" href={`mailto:${r.email}`}>{r.email}</a>{r.city ? ` · ${r.city}` : ''}</span>
                <span className="text-muted">signed up {days(r.signed_up)} days ago · {r.docs_approved} approved, {r.docs_pending} pending, {r.docs_rejected} rejected</span>
              </li>))}</ul>
          </section>
        )
      })}
    </div>
  )
}
