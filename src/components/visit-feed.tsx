'use client'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Upd = { id: string; kind: string; body: string | null; photo_path: string | null; created_at: string; url?: string }
/** Visit updates: the Pro posts notes and photos during a confirmed visit; both people can read them. */
export default function VisitFeed({ bookingId, isPro, canPost }: { bookingId: string; isPro: boolean; canPost: boolean }) {
  const supabase = createClient()
  const [items, setItems] = useState<Upd[]>([])
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const load = useCallback(async () => {
    const { data } = await supabase.from('visit_updates').select('id, kind, body, photo_path, created_at').eq('booking_id', bookingId).order('created_at')
    const rows: Upd[] = data || []
    for (const r of rows) if (r.photo_path) { const s = await supabase.storage.from('visit-photos').createSignedUrl(r.photo_path, 3600); r.url = s.data?.signedUrl }
    setItems(rows)
  }, [bookingId]) // eslint-disable-line
  useEffect(() => { load() }, [load])

  async function post(file?: File) {
    setErr(''); setBusy(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setBusy(false); return }
    let photo_path: string | null = null
    if (file) {
      if (file.size > 6 * 1024 * 1024 || !/^image\/(jpeg|png|webp)$/.test(file.type)) { setBusy(false); return setErr('Please use a JPG, PNG or WebP photo under 6 MB.') }
      photo_path = `${user.id}/${bookingId}-${Date.now()}.${file.type.split('/')[1]}`
      const up = await supabase.storage.from('visit-photos').upload(photo_path, file, { contentType: file.type })
      if (up.error) { setBusy(false); return setErr(up.error.message) }
    }
    const { error } = await supabase.from('visit_updates').insert({ booking_id: bookingId, kind: file ? 'photo' : 'note', body: text.trim() || null, photo_path })
    setBusy(false)
    if (error) return setErr(error.message)
    setText(''); load()
  }
  if (!items.length && !(isPro && canPost)) return null
  return (
    <section className="bg-surface border border-line rounded-2xl p-5 my-4">
      <h2 className="font-semibold mb-3">Visit updates</h2>
      <ul className="space-y-3">
        {items.map((u) => (
          <li key={u.id} className="text-sm">
            <span className="text-muted">{new Date(u.created_at).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
            {u.body && <p>{u.body}</p>}
            {u.url && <img src={u.url} alt="Photo from your visit" className="mt-2 rounded-xl max-h-64" />}
          </li>
        ))}
      </ul>
      {isPro && canPost && (
        <div className="mt-4 flex flex-wrap gap-2 items-center">
          <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)} placeholder="Share a quick update" className="flex-1 min-w-[10rem] border border-line rounded-xl px-3 py-2 bg-surface" aria-label="Update text" />
          <button disabled={busy || !text.trim()} onClick={() => post()} className="bg-matcha text-matcha-foreground rounded-full px-4 py-2 text-sm font-semibold disabled:opacity-40">Post</button>
          <label className="border border-matcha text-matcha-strong rounded-full px-4 py-2 text-sm font-semibold cursor-pointer">Add photo<input type="file" accept="image/jpeg,image/png,image/webp" capture="environment" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && post(e.target.files[0])} /></label>
        </div>
      )}
      {err && <p className="text-sm mt-2" role="alert">{err}</p>}
    </section>
  )
}
