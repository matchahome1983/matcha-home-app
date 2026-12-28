import { createClient } from '@/lib/supabase/server'

const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n')
const stamp = (d: string) => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')

// Subscribe in Google or Apple Calendar with: https://YOUR-APP/api/calendar/<token>.ics
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  const clean = token.replace(/\.ics$/, '')
  if (!/^[a-f0-9]{64}$/.test(clean)) return new Response('Not found', { status: 404 })
  const supabase = await createClient()
  const { data } = await supabase.rpc('calendar_feed', { p_token: clean })
  if (!data) return new Response('Not found', { status: 404 })
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Matcha Home//EN', 'X-WR-CALNAME:Matcha Home',
    ...(data as any[]).flatMap((b) => ['BEGIN:VEVENT', `UID:${b.id}@matchahome`, `DTSTAMP:${stamp(new Date().toISOString())}`, `DTSTART:${stamp(b.start_time)}`, `DTEND:${stamp(b.end_time)}`, `SUMMARY:${esc(b.summary)}`, 'END:VEVENT']), 'END:VCALENDAR']
  return new Response(lines.join('\r\n'), { headers: { 'Content-Type': 'text/calendar; charset=utf-8', 'Cache-Control': 'private, max-age=300' } })
}
