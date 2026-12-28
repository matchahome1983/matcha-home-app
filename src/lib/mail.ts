import { unsubLink } from '@/lib/unsub'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
export const mailReady = () => !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM && process.env.MAIL_ADDRESS)

// Sends one plain, friendly email through Resend. Marketing mail gets the unsubscribe link and your mailing address.
export async function sendMail(opts: { to: string; subject: string; text: string; marketing?: boolean }): Promise<boolean> {
  const key = process.env.RESEND_API_KEY, from = process.env.MAIL_FROM, address = process.env.MAIL_ADDRESS
  if (!key || !from || !address) return false
  const link = opts.marketing ? unsubLink(opts.to) : null
  const footer = link ? `<hr style="border:0;border-top:1px solid #ddd;margin:24px 0"><p style="font-size:12px;color:#666">Matcha Home, ${esc(address)}<br><a href="${link}">Unsubscribe</a></p>` : `<p style="font-size:12px;color:#666">Matcha Home, ${esc(address)}</p>`
  const html = '<div style="font-family:system-ui,sans-serif;line-height:1.6;max-width:36rem">' + opts.text.split(/\n{2,}/).map(p => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`).join('') + footer + '</div>'
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST', headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from, to: opts.to, subject: opts.subject, html, text: opts.text + (link ? `\n\n--\nMatcha Home, ${address}\nUnsubscribe: ${link}` : `\n\n--\nMatcha Home, ${address}`),
      ...(link ? { headers: { 'List-Unsubscribe': `<${link}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' } } : {}) }),
  })
  return res.ok
}

const SITE = () => process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'
export function welcomeEmail(kind: string, name?: string | null) {
  const first = (name || '').split(' ')[0] || 'there'
  if (kind === 'pro') return { subject: 'Welcome to Matcha Home', text: `Hi ${first},\n\nThanks for your interest in joining Matcha Home as a Pro. Families near Granite Bay are looking for trusted help.\n\nTo get started, create your free profile, add your services and hours, and upload your ID and background check. Our team reviews them, and you appear in search as soon as you are approved.\n\nStart here: ${SITE()}/signup\n\nQuestions? Just reply to this email.\n\nThe Matcha Home team` }
  if (kind === 'contact') return { subject: 'We got your message', text: `Hi ${first},\n\nThanks for reaching out. We received your message and will reply within one business day.\n\nThe Matcha Home team` }
  return { subject: 'Welcome to Matcha Home', text: `Hi ${first},\n\nThanks for your interest in Matcha Home. We connect Granite Bay families with ID and background-checked local Pros for childcare, Parent Support, house help, pet care and more.\n\nCreate a free account to see who is available this week: ${SITE()}/signup\n\nNot sure who to pick? Our Match me quiz finds the best fit in four questions.\n\nThe Matcha Home team` }
}
export function nurtureEmail(kind: string, name?: string | null) {
  const first = (name || '').split(' ')[0] || 'there'
  if (kind === 'pro') return { subject: 'Ready to get your first booking?', text: `Hi ${first},\n\nA quick reminder that families nearby are searching for Pros right now. It takes about ten minutes to set up your profile, and approval usually takes a few days.\n\nFinish your sign-up: ${SITE()}/signup\n\nThe Matcha Home team` }
  return { subject: 'Your Granite Bay help is a few taps away', text: `Hi ${first},\n\nStill looking for a trusted hand at home? Every Pro on Matcha Home is ID and background checked, and you can see real reviews from local families.\n\nSee who is available: ${SITE()}/signup\n\nThe Matcha Home team` }
}
