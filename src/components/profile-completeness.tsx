/** Pro profile checklist. Pass what you already loaded; nothing is fetched here. */
export default function ProfileCompleteness({ profile, serviceCount, hasHours, verified }: { profile: any; serviceCount: number; hasHours: boolean; verified: { id: boolean; background: boolean } }) {
  const steps: [string, boolean][] = [
    ['Add a photo', !!profile?.avatar_url], ['Write a short bio', (profile?.bio || '').length >= 40], ['Set your hourly rate', !!profile?.hourly_rate],
    ['Choose your services', serviceCount > 0], ['Set your weekly hours', hasHours], ['ID verified', verified.id], ['Background check approved', verified.background],
  ]
  const done = steps.filter(([, ok]) => ok).length, pct = Math.round((done / steps.length) * 100)
  if (pct === 100) return null
  return (
    <section className="bg-surface border border-line rounded-2xl p-5 my-4">
      <div className="flex justify-between"><h2 className="font-semibold">Your profile is {pct}% complete</h2></div>
      <div className="h-2 bg-surface-subtle rounded-full mt-2" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}><div className="h-2 bg-matcha rounded-full" style={{ width: `${pct}%` }} /></div>
      <ul className="text-sm mt-3 space-y-1">{steps.map(([t, ok]) => <li key={t} className={ok ? 'text-muted line-through' : ''}>{ok ? '✓ ' : '○ '}{t}</li>)}</ul>
    </section>
  )
}
