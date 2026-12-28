'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

type Item = { kind: 'id' | 'background' | 'livescan'; status: string; review_note: string | null; verified: boolean }

const COPY: Record<string, { title: string; need: string; how: React.ReactNode }> = {
  id: {
    title: 'ID verification', need: 'Everyone',
    how: <>Upload a clear photo of a current government photo ID (driver license, state ID or passport). Cover nothing; we check it matches your profile.</>,
  },
  background: {
    title: 'Background check', need: 'Everyone',
    how: <>Upload the result of a recent criminal background check from a screening company, or ask us which provider to use. Reports older than 12 months may be refused.</>,
  },
  livescan: {
    title: 'LiveScan fingerprint clearance', need: 'Only if you offer Childcare or Parent Support',
    how: (
      <>
        Get fingerprinted at a Live Scan site (<a className="underline" href="https://oag.ca.gov/fingerprints/locations" target="_blank" rel="noopener">find a site</a>).
        For in-home child care, apply through the{' '}
        <a className="underline" href="https://cdss.ca.gov/inforesources/calworks-child-care/trustline-background-check" target="_blank" rel="noopener">TrustLine registry</a>{' '}
        (questions: <a className="underline" href="tel:18008228490">1-800-822-8490</a>). Upload your Live Scan receipt and your clearance letter.
      </>
    ),
  },
}
const LABEL: Record<string, string> = { missing: 'Not uploaded', pending: 'In review', approved: 'Approved', rejected: 'Needs a new upload' }

export default function ProOnboarding() {
  const supabase = createClient()
  const [items, setItems] = useState<Item[]>([])
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState('')

  async function load() {
    const { data } = await supabase.rpc('my_onboarding')
    setItems((data as Item[]) || [])
  }
  useEffect(() => { load() }, []) // eslint-disable-line

  async function upload(kind: string, file: File) {
    setMsg('')
    if (file.size > 8 * 1024 * 1024) return setMsg('That file is over 8 MB. Please upload a smaller photo or PDF.')
    if (!/^(image\/(jpeg|png|webp)|application\/pdf)$/.test(file.type)) return setMsg('Please upload a JPG, PNG, WebP or PDF.')
    setBusy(kind)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setBusy(''); return setMsg('Please log in again.') }
    const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'bin'
    const path = `${user.id}/${kind}-${Date.now()}.${ext}`
    const up = await supabase.storage.from('pro-docs').upload(path, file, { contentType: file.type })
    if (up.error) { setBusy(''); return setMsg('Upload failed: ' + up.error.message) }
    const ins = await supabase.from('pro_documents').insert({ pro_id: user.id, kind, file_path: path })
    setBusy('')
    if (ins.error) return setMsg('Saved the file but could not record it: ' + ins.error.message)
    setMsg('Uploaded. Our team will review it soon.')
    load()
  }

  const by = Object.fromEntries(items.map((i) => [i.kind, i]))
  const ready = by.id?.verified && by.background?.verified

  return (
    <div className="max-w-2xl mx-auto p-4">
      <h1 className="text-2xl font-semibold">Get your profile live</h1>
      <p className="text-muted mt-1">Your profile stays hidden from families until your ID and background check are approved. Documents are private and seen only by our review team.</p>
      <div className={`mt-4 rounded-xl border p-4 ${ready ? 'border-matcha bg-sage-soft' : 'border-line bg-surface'}`}>
        {ready ? 'You are approved to go live for non-childcare services.' : 'Complete the two required items below to go live.'}
      </div>
      {msg && <p className="mt-3 text-sm" role="status">{msg}</p>}
      <div className="mt-4 space-y-4">
        {(['id', 'background', 'livescan'] as const).map((k) => {
          const it = by[k]; const status = it?.verified ? 'approved' : it?.status || 'missing'
          return (
            <section key={k} className="bg-surface border border-line rounded-2xl p-5">
              <div className="flex justify-between gap-3">
                <h2 className="font-semibold">{COPY[k].title}</h2>
                <span className="text-sm font-medium text-matcha-strong">{LABEL[status]}</span>
              </div>
              <p className="text-xs text-muted">Required for: {COPY[k].need}</p>
              <p className="text-sm text-muted mt-2">{COPY[k].how}</p>
              {it?.review_note && status === 'rejected' && <p className="text-sm mt-2">Reviewer note: {it.review_note}</p>}
              {status !== 'approved' && (
                <label className="inline-block mt-3 px-4 py-2 rounded-full border border-matcha text-matcha-strong cursor-pointer text-sm font-medium">
                  {busy === k ? 'Uploading…' : status === 'missing' ? 'Upload file' : 'Upload a new file'}
                  <input type="file" className="sr-only" accept="image/jpeg,image/png,image/webp,application/pdf" disabled={!!busy}
                    onChange={(e) => e.target.files?.[0] && upload(k, e.target.files[0])} />
                </label>
              )}
            </section>
          )
        })}
      </div>
      <p className="text-xs text-muted mt-4">Childcare and Parent Support can be added after your LiveScan clearance is approved.</p>
    </div>
  )
}
