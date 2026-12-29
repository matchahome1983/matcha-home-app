import Link from 'next/link'

const FAQ: [string, [string, string][]][] = [
  ['Booking', [
    ['How do I book?', 'Search or tap Match me, open a Pro, pick a time and send your request. The Pro accepts, and you get a notification. Instant Book skips the wait when a Pro is available now.'],
    ['How do I pay?', 'Families pay the Pro directly, the way you agreed. Matcha Home does not hold your money. Instant Book adds a small fee (15%, or 7.5% with Plus), recorded on the booking.'],
    ['Can I cancel?', 'Yes. Cancelling early is free, and the free window depends on the length of the visit. Later cancellations may carry a fee. Your first late cancellation is free. The details are on the booking page.'],
  ]],
  ['Safety and trust', [
    ['How are Pros checked?', 'Pros upload an ID and a background check that our team reviews. Child and parent care also needs a LiveScan. You see the checks as badges on every profile.'],
    ['What is a Top Pro?', 'A Pro with at least 5 finished visits and a 4.7 or better average from 3 or more reviews.'],
    ['What is Spotlight?', 'A paid placement. Pros pay to appear first, and it is always labelled Sponsored. It does not change their reviews or checks.'],
    ['What if something goes wrong?', 'Read our Safety Center under More. Use Report a problem on any profile or booking. During a visit, the safety check-in and SOS buttons are on the booking page. In an emergency, call 911.'],
  ]],
  ['Plus', [
    ['What does Plus include?', 'Your Circle, Neighbor Circles, messaging before you book, no ads and half-price Instant Book. It is month to month, and you can cancel in Settings.'],
    ['Can I try it first?', 'If you have a promo code, add it under More > Promo code.'],
  ]],
  ['For Pros', [
    ['How do I get approved?', 'Finish your profile, upload your ID and background check, and our team reviews them. Most reviews finish within a few days.'],
    ['How do I bring my own clients?', 'Under More > Share and grow, pick your page link (matchahome.com/p/yourname), add an intro video, and ask past families for references. Your clients can book you for free.'],
    ['What if a family does not show up?', 'Open the booking after the visit time and tap Mark as no-show. It is added to their record, and nothing is charged.'],
    ['Am I an employee?', 'No. Pros are independent contractors who set their own prices and hours.'],
    ['How do I get more bookings?', 'Keep your hours up to date, reply to reviews, and check Insights. Spotlight puts you at the top for a set time.'],
  ]],
]

export default function HelpPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-8">
      <header><h1 className="text-3xl sm:text-4xl font-semibold">Help</h1><p className="text-muted mt-1">Quick answers. Still stuck? <a className="text-matcha font-semibold underline" href="mailto:support@matchahome.com">Email us</a>.</p></header>
      {FAQ.map(([g, qs]) => (
        <section key={g}><h2 className="text-lg font-semibold mb-3">{g}</h2>
          <div className="bg-surface border border-line rounded-3xl divide-y divide-line">{qs.map(([q, a]) => <details key={q} className="group p-5"><summary className="font-medium cursor-pointer list-none flex justify-between gap-4">{q}<span aria-hidden className="text-muted group-open:rotate-45 transition">+</span></summary><p className="text-sm text-muted mt-2 leading-relaxed">{a}</p></details>)}</div>
        </section>
      ))}
      <p className="text-sm text-muted">Also see <Link href="/dashboard/more" className="underline">More</Link> for tools and settings.</p>
    </div>
  )
}
