import { requireAdmin } from '@/lib/admin'
import { createClient } from '@/lib/supabase/server'
import { indexingAllowed } from '@/lib/launch'

export const dynamic = 'force-dynamic'
const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'

type Item = [name: string, why: string]
const GROUPS: { title: string; note?: string; items: Item[] }[] = [
  { title: '1. Must have to start', items: [
    ['NEXT_PUBLIC_SUPABASE_URL', 'Connects the app to your database'], ['NEXT_PUBLIC_SUPABASE_ANON_KEY', 'Public database key'],
    ['SUPABASE_SERVICE_ROLE_KEY', 'Private database key for background tasks'], ['NEXT_PUBLIC_SITE_URL', 'Your app address, used in emails and links'] ] },
  { title: '2. Email', items: [
    ['RESEND_API_KEY', 'Sends welcome, follow-up and digest emails'], ['MAIL_FROM', 'The “from” name and address, for example Matcha Home <hello@yourdomain.com>'],
    ['MAIL_ADDRESS', 'Your mailing address, required in marketing email footers'], ['UNSUBSCRIBE_SECRET', 'Makes unsubscribe links safe'] ] },
  { title: '3. Automation', items: [
    ['CRON_SECRET', 'Lets Vercel run the daily job (16+ characters)'], ['LEAD_WEBHOOK_SECRET', 'Welcome email to website sign-ups'],
    ['PUSH_WEBHOOK_SECRET', 'Phone alerts'], ['ADMIN_EMAIL', 'Where the “needs you” and Monday emails go'] ] },
  { title: '4. Phone alerts', items: [
    ['NEXT_PUBLIC_VAPID_PUBLIC_KEY', 'Public key for phone alerts'], ['VAPID_PRIVATE_KEY', 'Private key for phone alerts'], ['VAPID_SUBJECT', 'Your contact, for example mailto:you@yourdomain.com'] ] },
  { title: 'Optional', items: [['OPENAI_API_KEY', 'Smarter understanding in the “Match me” text box. Works without it']] },
  { title: 'Later (payments)', note: 'Not needed to start. Everyone gets the early-adopter free period.', items: [
    ['STRIPE_SECRET_KEY', 'Plus billing'], ['STRIPE_WEBHOOK_SECRET', 'Plus billing'], ['STRIPE_PRICE_PLUS_MONTHLY', 'Plus billing'], ['STRIPE_PRICE_PLUS_YEARLY', 'Plus billing'] ] },
]

const Dot = ({ ok, warn }: { ok: boolean; warn?: boolean }) => <span aria-hidden className={`inline-block h-2.5 w-2.5 rounded-full mr-2 ${ok ? 'bg-green-600' : warn ? 'bg-amber-500' : 'bg-red-500'}`} />

export default async function LaunchCheck() {
  await requireAdmin()
  const sb = await createClient()
  const { data: db, error } = await sb.rpc('admin_launch_checks')
  const site = SITE()
  const set = (n: string) => !!process.env[n]
  const missingRequired = GROUPS.slice(0, 4).flatMap(g => g.items).filter(([n]) => !set(n)).map(([n]) => n)
  const d: any = db || {}
  const dbIssues = error ? 1 : (d.missing_functions?.length || 0) + (d.tables_without_rls?.length || 0) + (d.missing_jobs?.length || 0)

  return (
    <div className="max-w-3xl space-y-8">
      <header>
        <h1 className="text-3xl sm:text-4xl font-semibold">Launch check</h1>
        <p className="text-muted mt-1">Everything that must be set before real families and Pros arrive. Green is done. Names only; values are never shown here.</p>
      </header>

      <section className={`rounded-3xl p-5 border ${missingRequired.length || dbIssues ? 'bg-amber-50 border-amber-200' : 'bg-sage-soft border-matcha/30'}`}>
        <p className="font-semibold">{missingRequired.length || dbIssues ? `${missingRequired.length + dbIssues} item${missingRequired.length + dbIssues === 1 ? '' : 's'} left before you invite people` : 'Everything required is in place. You are ready to add users.'}</p>
        <p className="text-sm text-muted mt-1">Search engines: <b>{indexingAllowed() ? 'OPEN. Pages can be listed on Google.' : 'CLOSED. Pages ask Google not to list them (right for now).'}</b> To open at launch, set ALLOW_INDEXING to true in Vercel and redeploy.</p>
      </section>

      {GROUPS.map(g => (
        <section key={g.title} className="space-y-2">
          <h2 className="font-semibold">{g.title}</h2>
          {g.note && <p className="text-sm text-muted">{g.note}</p>}
          <ul className="bg-surface border border-line rounded-2xl divide-y divide-line">{g.items.map(([n, why]) => (
            <li key={n} className="p-3 sm:p-4 flex items-start gap-3 text-sm"><span className="pt-1.5"><Dot ok={set(n)} warn={g.title.startsWith('Optional') || g.title.startsWith('Later')} /></span>
              <div className="min-w-0 flex-1"><p className="font-mono text-[13px] break-all">{n}</p><p className="text-muted">{why}</p></div>
              <span className="text-xs font-semibold shrink-0">{set(n) ? 'Set' : 'Not set'}</span></li>))}</ul>
        </section>))}

      <section className="space-y-2">
        <h2 className="font-semibold">5. Three webhooks in Supabase (Database &gt; Webhooks &gt; Create)</h2>
        <p className="text-sm text-muted">These cannot be checked from here. If a welcome email or phone alert never arrives, open the webhook in Supabase and look at its recent calls.</p>
        <ul className="bg-surface border border-line rounded-2xl divide-y divide-line text-sm">
          {[['lead-welcome', 'Table leads, event Insert', `${site}/api/webhooks/lead`, 'LEAD_WEBHOOK_SECRET'],
            ['push-alerts', 'Table notifications, event Insert', `${site}/api/webhooks/push`, 'PUSH_WEBHOOK_SECRET'],
            ['notification-email', 'Table notifications, event Insert (HTTP request to the function)', 'https://apcesaukgaennaqkepfo.supabase.co/functions/v1/send-notification-email', 'the WEBHOOK_SECRET saved in Supabase (Edge Functions, Secrets)']].map(([n, t, u, h]) => (
            <li key={n} className="p-3 sm:p-4"><p className="font-semibold">{n}</p><p className="text-muted">{t}</p><p className="font-mono text-[12px] break-all mt-1">{u}</p>
              <p className="text-muted mt-1">Method POST. Header name <span className="font-mono">x-webhook-secret</span>, value = {n === 'notification-email' ? h : <>your {h}</>}.</p></li>))}
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold">6. Database</h2>
        {error ? <p role="alert" className="text-sm text-red-700">Could not check: {error.message}. Run database/v10-7.sql in Supabase first.</p> : (
          <ul className="bg-surface border border-line rounded-2xl divide-y divide-line text-sm">
            <li className="p-3 sm:p-4"><Dot ok={!d.missing_functions?.length} />Database functions: {d.missing_functions?.length ? `missing ${d.missing_functions.join(', ')}. Re-run the SQL files in order.` : 'all present'}</li>
            <li className="p-3 sm:p-4"><Dot ok={!d.tables_without_rls?.length} />Row-level security: {d.tables_without_rls?.length ? `OFF on ${d.tables_without_rls.join(', ')}. Ask your developer before launch.` : 'on for every table'}</li>
            <li className="p-3 sm:p-4"><Dot ok={!d.missing_jobs?.length} />Automatic jobs: {d.missing_jobs?.length ? `missing ${d.missing_jobs.join(', ')}. Re-run v10-2, v10-5 and v10-6 and check pg_cron is on.` : 'all 7 scheduled'}</li>
            <li className="p-3 sm:p-4"><Dot ok={(d.admins || 0) >= 1} />Admin accounts: {d.admins ?? 0}</li>
            <li className="p-3 sm:p-4"><Dot ok warn />Right now: {d.families ?? 0} families, {d.pros ?? 0} Pros ({d.live_pros ?? 0} live), {d.bookings ?? 0} bookings, {d.leads ?? 0} website leads. Test accounts? See database/OPTIONAL-clear-test-data.sql.</li>
            <li className="p-3 sm:p-4"><Dot ok={(d.buckets || []).filter((b: any) => ['pro-docs', 'visit-photos'].includes(b.name) && b.public).length === 0} />Private file storage: {(d.buckets || []).map((b: any) => `${b.name} (${b.public ? 'public' : 'private'})`).join(', ') || 'none found'}. pro-docs (IDs) and visit-photos must be private.</li>
            <li className="p-3 sm:p-4"><Dot ok={!(d.anon_functions || []).some((f: any) => !f.expected)} warn />Functions open to signed-out visitors: {(d.anon_functions || []).map((f: any) => f.name + (f.expected ? '' : ' (review)')).join(', ') || 'none'}. Items marked review are usually harmless helpers; send the list to your developer if unsure.</li>
          </ul>)}
      </section>
    </div>
  )
}
