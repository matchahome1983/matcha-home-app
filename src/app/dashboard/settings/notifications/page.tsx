'use client'
import { useEffect, useState } from 'react'
import PushToggle from '@/components/push-toggle'
import { createClient } from '@/lib/supabase/client'
const box = 'border border-line rounded-xl px-3 py-2 bg-surface'
export default function NotificationSettings() {
  const supabase = createClient()
  const [p, setP] = useState<any>({ nudges_enabled: true, email_enabled: true, sms_enabled: false, quiet_start: '', quiet_end: '' })
  const [msg, setMsg] = useState('')
  useEffect(() => { supabase.from('notification_prefs').select('*').maybeSingle().then(({ data }) => data && setP({ ...data, quiet_start: data.quiet_start?.slice(0, 5) || '', quiet_end: data.quiet_end?.slice(0, 5) || '' })) }, []) // eslint-disable-line
  async function save() {
    const { data: { user } } = await supabase.auth.getUser(); if (!user) return
    const { error } = await supabase.from('notification_prefs').upsert({ user_id: user.id, email_enabled: p.email_enabled, sms_enabled: p.sms_enabled, nudges_enabled: p.nudges_enabled !== false, quiet_start: p.quiet_start || null, quiet_end: p.quiet_end || null, updated_at: new Date().toISOString() })
    setMsg(error ? error.message : 'Saved.')
  }
  return (
    <div className="max-w-xl mx-auto p-4 space-y-4">
      <h1 className="text-2xl font-semibold">Notifications</h1>
      <label className="flex items-center gap-2"><input type="checkbox" checked={p.email_enabled} onChange={(e) => setP({ ...p, email_enabled: e.target.checked })} /> Email me about bookings and messages</label>
      <PushToggle />
      <label className="flex items-center gap-2"><input type="checkbox" checked={p.nudges_enabled !== false} onChange={(e) => setP({ ...p, nudges_enabled: e.target.checked })} /> Friendly reminders and tips (openings, rebook prompts, profile tips)</label>
      <label className="flex items-center gap-2"><input type="checkbox" checked={p.sms_enabled} onChange={(e) => setP({ ...p, sms_enabled: e.target.checked })} /> Text me (when available)</label>
      <div className="grid grid-cols-2 gap-3"><label className="text-sm">Quiet hours start<input className={`${box} w-full`} type="time" value={p.quiet_start} onChange={(e) => setP({ ...p, quiet_start: e.target.value })} /></label>
        <label className="text-sm">Quiet hours end<input className={`${box} w-full`} type="time" value={p.quiet_end} onChange={(e) => setP({ ...p, quiet_end: e.target.value })} /></label></div>
      <p className="text-xs text-muted">Safety alerts and bookings starting within an hour are always sent. Your choices are saved now; the email function must be updated to honor them (see README).</p>
      <button onClick={save} className="bg-matcha text-matcha-foreground rounded-full px-6 py-2.5 font-semibold">Save</button>
      {msg && <p className="text-sm" role="status">{msg}</p>}
    </div>
  )
}
