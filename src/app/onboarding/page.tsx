'use client'

// Pro onboarding (v7). One guided flow: services and prices, weekly hours, about you, then next steps.
// Everything it saves is what the booking page needs: service names, rates, weekly hours, city, bio.
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { SERVICES, rateFields } from '@/lib/services'
import PhotoUpload from '@/app/dashboard/profile/photo-upload'

const CERTS = ['CPR / First Aid', 'Food Safety', 'Early Childhood Education']
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const HOURS = Array.from({ length: 33 }, (_, i) => { const m = 6 * 60 + i * 30; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}` })
const label = (t: string) => { const [h, m] = t.split(':').map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}` }

type Win = { on: boolean; start: string; end: string }
const emptyWeek = (): Record<string, Win> => Object.fromEntries(DAYS.map(d => [d, { on: false, start: '09:00', end: '17:00' }]))

export default function ProOnboarding() {
  const supabase = createClient()
  const router = useRouter()
  const [step, setStep] = useState(1)
  const [uid, setUid] = useState('')
  const [services, setServices] = useState<string[]>([])
  const [rates, setRates] = useState<Record<string, Record<string, string>>>({})
  const [week, setWeek] = useState(emptyWeek())
  const [city, setCity] = useState('')
  const [bio, setBio] = useState('')
  const [certs, setCerts] = useState<string[]>([])
  const [availableNow, setAvailableNow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [heldBack, setHeldBack] = useState<string[]>([])

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) { router.replace('/login'); return }
      const { data: p } = await supabase.from('profiles').select('role, city, bio, avatar_url').eq('id', user.id).single()
      if (p?.role && p.role !== 'pro') { router.replace('/onboarding/client'); return }
      setUid(user.id); setCity(p?.city || ''); setBio(p?.bio || '')
    })()
  }, [])

  const toggle = (list: string[], set: (v: string[]) => void, v: string) => set(list.includes(v) ? list.filter(x => x !== v) : [...list, v])
  const setRate = (s: string, f: string, v: string) => setRates(r => ({ ...r, [s]: { ...(r[s] || {}), [f]: v.replace(/[^0-9.]/g, '').slice(0, 6) } }))
  const setDay = (d: string, patch: Partial<Win>) => setWeek(w => ({ ...w, [d]: { ...w[d], ...patch } }))
  const preset = (days: string[], start: string, end: string) => setWeek(w => Object.fromEntries(DAYS.map(d => [d, days.includes(d) ? { on: true, start, end } : w[d]])))

  const hourlyOf = (s: string) => Number(rates[s]?.['Per hour'])
  const missingHourly = services.filter(s => rateFields(s).includes('Per hour') && !(hourlyOf(s) > 0))
  const badWindow = DAYS.find(d => week[d].on && week[d].start >= week[d].end)
  const anyDay = DAYS.some(d => week[d].on)

  function next(to: number) { setErr(''); setStep(to) }

  function checkStep1() {
    if (!services.length) return setErr('Pick at least one service you offer.')
    next(2)
  }
  function checkStep2() {
    for (const s of services) for (const f of rateFields(s)) {
      const v = rates[s]?.[f]; if (v && (Number(v) <= 0 || Number(v) > 1000)) return setErr(`Please check the price for ${s}: ${f}.`)
    }
    if (missingHourly.length) return setErr(`Add an hourly price for ${missingHourly.join(', ')}. Families see an estimate before they book. You can change prices any time.`)
    next(3)
  }
  function checkStep3() {
    if (!anyDay) return setErr('Pick at least one day you can work. You can change this any time.')
    if (badWindow) return setErr(`On ${badWindow} the end time must be after the start time.`)
    next(4)
  }

  async function finish() {
    if (!uid) return
    if (city.trim().length < 2) return setErr('Please add your city so nearby families can find you.')
    setBusy(true); setErr('')
    try {
      const cleanRates = (s: string) => Object.fromEntries(Object.entries(rates[s] || {}).filter(([, v]) => Number(v) > 0))
      const del1 = await supabase.from('pro_services').delete().eq('pro_id', uid); if (del1.error) throw del1.error
      // Childcare and Parent Support are blocked by the database until LiveScan is approved. Save each service on its own,
      // so one blocked service never throws away the others.
      const held: string[] = []
      for (const name of services) {
        const r = await supabase.from('pro_services').insert({ pro_id: uid, service_name: name, rates: cleanRates(name) })
        if (r.error) { if (/livescan/i.test(r.error.message)) held.push(name); else throw r.error }
      }
      setHeldBack(held)
      if (held.length === services.length) throw new Error('Childcare and Parent Support go live after your LiveScan is approved. Please also pick at least one other service, or finish verification first.')

      const del2 = await supabase.from('availability').delete().eq('pro_id', uid); if (del2.error) throw del2.error
      const rows = DAYS.filter(d => week[d].on).map(d => ({ pro_id: uid, day_of_week: d, start_time: week[d].start, end_time: week[d].end }))
      if (rows.length) { const ins2 = await supabase.from('availability').insert(rows); if (ins2.error) throw ins2.error }

      await supabase.from('pro_certifications').delete().eq('pro_id', uid)
      if (certs.length) await supabase.from('pro_certifications').insert(certs.map(name => ({ pro_id: uid, cert_name: name })))

      const lowest = Math.min(...services.map(hourlyOf).filter(n => n > 0))
      const upd = await supabase.from('profiles').update({
        city: city.trim(), bio: bio.trim() || null, available_now: availableNow,
        ...(Number.isFinite(lowest) ? { hourly_rate: lowest } : {}),
      }).eq('id', uid)
      if (upd.error) throw upd.error
      setStep(5)
    } catch (e: any) {
      setErr('We could not save everything: ' + (e?.message || 'please try again') + '. Your answers are still here, so you can press Finish again.')
    }
    setBusy(false)
  }

  const btn = 'flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl font-medium disabled:opacity-50'
  const ghost = 'flex-1 border border-line py-3 rounded-xl'
  const input = 'w-full border border-line bg-surface rounded-xl px-3 py-2.5 text-base focus:outline-none focus:border-matcha'
  const Err = () => err ? <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-4">{err}</p> : null

  return (
    <div>
      {step < 5 && (
        <div className="mb-8">
          <div className="flex gap-1 mb-2" aria-hidden>{[1, 2, 3, 4].map(i => <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-matcha' : 'bg-line'}`} />)}</div>
          <p className="text-xs text-muted">Step {step} of 4. About 3 minutes. You can change everything later.</p>
        </div>
      )}

      {step === 1 && (<>
        <h1 className="text-2xl font-semibold mb-2">What can you help with?</h1>
        <p className="text-muted mb-6">Pick every service you offer.</p>
        <div className="flex flex-wrap gap-2 mb-6">
          {SERVICES.map(s => <button key={s} type="button" aria-pressed={services.includes(s)} onClick={() => toggle(services, setServices, s)}
            className={`px-4 py-2.5 rounded-full text-sm border min-h-[44px] ${services.includes(s) ? 'bg-matcha text-matcha-foreground border-matcha' : 'border-line'}`}>{s}</button>)}
        </div>
        <Err /><button type="button" onClick={checkStep1} className={`w-full ${btn}`}>Continue</button>
      </>)}

      {step === 2 && (<>
        <h1 className="text-2xl font-semibold mb-2">Set your prices</h1>
        <p className="text-muted mb-5">Families see an estimate before they book, and they pay you directly. Dollars, no cents needed.</p>
        <div className="space-y-4 mb-6">
          {services.map(s => (
            <fieldset key={s} className="bg-surface border border-line rounded-2xl p-4">
              <legend className="font-medium px-1">{s}</legend>
              <div className="grid grid-cols-2 gap-3">
                {rateFields(s).map(f => (
                  <label key={f} className="text-xs text-muted">{f}
                    <div className="relative mt-1"><span className="absolute left-3 top-1/2 -translate-y-1/2 text-muted">$</span>
                      <input inputMode="decimal" value={rates[s]?.[f] || ''} onChange={e => setRate(s, f, e.target.value)} className={`${input} pl-7`} placeholder="0" /></div>
                  </label>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
        <Err />
        <div className="flex gap-3"><button type="button" onClick={() => next(1)} className={ghost}>Back</button><button type="button" onClick={checkStep2} className={btn}>Continue</button></div>
      </>)}

      {step === 3 && (<>
        <h1 className="text-2xl font-semibold mb-2">When are you usually free?</h1>
        <p className="text-muted mb-4">Families can only book inside these hours. Add or change windows later in Availability.</p>
        <div className="flex flex-wrap gap-2 mb-4">
          <button type="button" className="px-3 py-2 rounded-full border border-line text-sm" onClick={() => preset(DAYS.slice(0, 5), '09:00', '17:00')}>Weekdays 9 to 5</button>
          <button type="button" className="px-3 py-2 rounded-full border border-line text-sm" onClick={() => preset(DAYS.slice(0, 5), '15:00', '20:00')}>Weekday afternoons</button>
          <button type="button" className="px-3 py-2 rounded-full border border-line text-sm" onClick={() => preset(DAYS.slice(5), '09:00', '17:00')}>Weekends</button>
          <button type="button" className="px-3 py-2 rounded-full border border-line text-sm" onClick={() => setWeek(emptyWeek())}>Clear</button>
        </div>
        <div className="space-y-2 mb-6">
          {DAYS.map(d => (
            <div key={d} className="flex items-center gap-2 bg-surface border border-line rounded-xl px-3 py-2">
              <label className="flex items-center gap-2 w-28 shrink-0 text-sm font-medium"><input type="checkbox" checked={week[d].on} onChange={e => setDay(d, { on: e.target.checked })} className="w-4 h-4" />{d.slice(0, 3)}</label>
              {week[d].on ? (<>
                <select aria-label={`${d} start`} value={week[d].start} onChange={e => setDay(d, { start: e.target.value })} className="border border-line rounded-lg px-2 py-1.5 text-sm bg-surface">{HOURS.map(h => <option key={h} value={h}>{label(h)}</option>)}</select>
                <span className="text-muted text-sm">to</span>
                <select aria-label={`${d} end`} value={week[d].end} onChange={e => setDay(d, { end: e.target.value })} className="border border-line rounded-lg px-2 py-1.5 text-sm bg-surface">{HOURS.map(h => <option key={h} value={h}>{label(h)}</option>)}</select>
              </>) : <span className="text-xs text-muted">Not available</span>}
            </div>
          ))}
        </div>
        <Err />
        <div className="flex gap-3"><button type="button" onClick={() => next(2)} className={ghost}>Back</button><button type="button" onClick={checkStep3} className={btn}>Continue</button></div>
      </>)}

      {step === 4 && (<>
        <h1 className="text-2xl font-semibold mb-2">A little about you</h1>
        <p className="text-muted mb-5">A friendly photo and a few sentences make families much more likely to book you.</p>
        {uid && <div className="mb-5"><PhotoUpload userId={uid} /></div>}
        <label className="block text-sm font-medium mb-1" htmlFor="city">Your city</label>
        <input id="city" value={city} onChange={e => setCity(e.target.value)} maxLength={60} placeholder="Granite Bay" className={`${input} mb-4`} />
        <label className="block text-sm font-medium mb-1" htmlFor="bio">About you</label>
        <textarea id="bio" rows={4} maxLength={600} value={bio} onChange={e => setBio(e.target.value)} placeholder="How long you have helped families, what you are great at, and what a visit with you feels like." className={`${input} mb-4`} />
        <p className="text-sm font-medium mb-2">Certifications (optional)</p>
        <div className="flex flex-wrap gap-2 mb-5">
          {CERTS.map(c => <button key={c} type="button" aria-pressed={certs.includes(c)} onClick={() => toggle(certs, setCerts, c)} className={`px-4 py-2.5 rounded-full text-sm border min-h-[44px] ${certs.includes(c) ? 'bg-matcha text-matcha-foreground border-matcha' : 'border-line'}`}>{c}</button>)}
        </div>
        <label className="flex items-center gap-3 p-4 bg-surface rounded-2xl border border-line mb-6">
          <input type="checkbox" checked={availableNow} onChange={e => setAvailableNow(e.target.checked)} className="w-5 h-5" />
          <span><span className="font-medium block">Turn on Available now</span><span className="text-xs text-muted">Lets nearby families Instant Book you. Switch it off any time.</span></span>
        </label>
        <Err />
        <div className="flex gap-3"><button type="button" onClick={() => next(3)} className={ghost}>Back</button><button type="button" onClick={finish} disabled={busy} className={btn}>{busy ? 'Saving...' : 'Finish'}</button></div>
      </>)}

      {step === 5 && (<>
        <h1 className="text-2xl font-semibold mb-2">You are set up. One more step.</h1>
        <p className="text-muted mb-5">Families can only see and book you once you are verified. This is how we keep every family safe.</p>
        {heldBack.length > 0 && <p role="status" className="text-sm bg-amber-50 border border-amber-100 text-amber-900 rounded-xl px-3 py-2 mb-5">{heldBack.join(' and ')} will be added to your profile after your LiveScan is approved. Everything else is saved.</p>}
        <ol className="space-y-3 mb-6">
          <li className="bg-surface border border-line rounded-2xl p-4"><b>1. Get verified.</b> <span className="text-muted text-sm">Upload your ID and background check. Our team reviews it.</span></li>
          <li className="bg-surface border border-line rounded-2xl p-4"><b>2. Check your hours.</b> <span className="text-muted text-sm">Fine-tune them any time under Availability.</span></li>
          <li className="bg-surface border border-line rounded-2xl p-4"><b>3. Get your first booking.</b> <span className="text-muted text-sm">Share your profile link with neighbors to build your Circle.</span></li>
        </ol>
        <Link href="/dashboard/pro/onboarding" className="block text-center w-full bg-matcha text-matcha-foreground py-3 rounded-xl font-medium mb-3">Get verified now</Link>
        <Link href="/dashboard" className="block text-center w-full border border-line py-3 rounded-xl">Go to my dashboard</Link>
      </>)}
    </div>
  )
}
