'use client'
export const PRO_REPLIES = ['I am on my way.', 'Running about 10 minutes late, sorry!', 'I have arrived.', 'Thanks for booking, I will be there.', 'Could you share any gate or parking details?', 'All done. Everything went well.']
export const FAMILY_REPLIES = ['Thank you!', 'Could we move the start time a little?', 'Please use the side door.', 'We are running a few minutes late.']
/** Tap-to-send message chips. onPick receives the text; put it in your message box or send it. */
export default function QuickReplies({ isPro, onPick }: { isPro: boolean; onPick: (t: string) => void }) {
  return <div className="flex gap-2 overflow-x-auto py-2" aria-label="Quick replies">{(isPro ? PRO_REPLIES : FAMILY_REPLIES).map((t) => <button key={t} type="button" onClick={() => onPick(t)} className="shrink-0 border border-line rounded-full px-3 py-1.5 text-sm bg-surface">{t}</button>)}</div>
}
