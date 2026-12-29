import Link from 'next/link'

const checks: [string, string][] = [
  ['ID verified', 'Every Pro uploads a government ID. Our team reviews it before the Pro can appear in search.'],
  ['Background check', 'Pros upload a background check that our team reviews and approves. Approvals have expiry dates, and we track them so expired checks come off the profile.'],
  ['LiveScan for child and parent care', 'Childcare and Parent Support Pros also need an approved LiveScan fingerprint check before they can offer those services.'],
  ['Certifications', 'CPR and other certifications are shown only when a document has been uploaded.'],
]
const tools: [string, string][] = [
  ['Safety check-in', 'During a visit, the Pro can check in and you can see it on the booking page.'],
  ['SOS button', 'One tap alerts the people you chose. In an emergency, always call 911 first.'],
  ['Door PIN', 'Each booking gets its own PIN so you can confirm who is at the door.'],
  ['Visit updates', 'Pros can post notes and photos during a visit.'],
  ['Block and report', 'Block anyone, or use “Report a problem” on any profile or booking. Our team reviews every report.'],
  ['No-show records', 'Pros can mark a family as a no-show, and families can report a Pro who did not arrive. Nothing is charged; it is part of their record.'],
]
const tips = ['Read reviews and look at how many families booked them again.', 'Message the Pro and ask about their experience with your kids, pets or parent.', 'Share the visit with a trusted person using the booking share link.', 'Leave emergency contacts and house notes in your family profile.', 'Never pay or share personal details outside the booking. Report anyone who asks you to.']

export default function SafetyPage() {
  const card = 'bg-surface border border-line rounded-3xl p-6'
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <header><span className="inline-flex text-xs font-semibold bg-sage-soft text-matcha px-3 py-1 rounded-full">Safety Center</span><h1 className="text-3xl sm:text-4xl font-semibold mt-3">How we help keep you safe</h1><p className="text-muted mt-2">Trust is the whole point of Matcha Home. Here is what we check, what tools you have, and what to do if something feels wrong.</p></header>
      <section className={card}><h2 className="font-semibold text-lg mb-3">What we check</h2><ul className="space-y-3">{checks.map(([t, d]) => <li key={t}><p className="font-medium">✓ {t}</p><p className="text-sm text-muted">{d}</p></li>)}</ul></section>
      <section className={card}><h2 className="font-semibold text-lg mb-3">Tools during a visit</h2><ul className="grid sm:grid-cols-2 gap-4">{tools.map(([t, d]) => <li key={t}><p className="font-medium">{t}</p><p className="text-sm text-muted">{d}</p></li>)}</ul></section>
      <section className={card}><h2 className="font-semibold text-lg mb-3">Smart hiring tips</h2><ul className="list-disc pl-5 space-y-1.5 text-sm">{tips.map(t => <li key={t}>{t}</li>)}</ul></section>
      <section className="bg-red-50 border border-red-200 rounded-3xl p-6"><h2 className="font-semibold text-lg text-red-900">If something is wrong</h2>
        <p className="text-sm text-red-900 mt-1">In an emergency, call 911. For anything else, tell us on any profile or booking with “Report a problem”, or email <a className="underline font-medium" href="mailto:support@matchahome.com">support@matchahome.com</a>.</p></section>
      <p className="text-xs text-muted">No background check can predict behavior or guarantee safety, and checks may not show a person’s entire history. Pros are independent contractors, not employees of Matcha Home. Use your own judgment, and see our <Link href="/dashboard/help" className="underline">Help page</Link>.</p>
    </div>
  )
}
