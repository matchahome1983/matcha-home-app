import { createHmac, timingSafeEqual } from 'crypto'

// Signed unsubscribe links. Set UNSUBSCRIBE_SECRET in Vercel to any long random text.
function secret() {
  const s = process.env.UNSUBSCRIBE_SECRET
  if (!s || s.length < 16) throw new Error('Set UNSUBSCRIBE_SECRET (16+ characters)')
  return s
}
export const signEmail = (email: string) => createHmac('sha256', secret()).update(email.toLowerCase()).digest('hex').slice(0, 32)
export function verifyEmail(email: string, token: string) {
  try {
    const a = Buffer.from(signEmail(email)); const b = Buffer.from(token)
    return a.length === b.length && timingSafeEqual(a, b)
  } catch { return false }
}
export const unsubLink = (email: string) => {
  const site = process.env.NEXT_PUBLIC_SITE_URL || 'https://matcha-home-app.vercel.app'
  return `${site}/api/unsubscribe?e=${encodeURIComponent(email)}&t=${signEmail(email)}`
}
