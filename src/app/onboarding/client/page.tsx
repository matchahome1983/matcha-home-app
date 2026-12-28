'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function ClientOnboarding() {
  const [step, setStep] = useState(1)
  const [needsChildcare, setNeedsChildcare] = useState(false)
  const [numKids, setNumKids] = useState('')
  const [kidsAges, setKidsAges] = useState('')
  const [needsHomework, setNeedsHomework] = useState(false)
  const [subjects, setSubjects] = useState<string[]>([])
  const [grade, setGrade] = useState('')
  const [needsHouse, setNeedsHouse] = useState(false)
  const [tasks, setTasks] = useState<string[]>([])
  const [times, setTimes] = useState<string[]>([])
  const [days, setDays] = useState<string[]>([])
  const [frequency, setFrequency] = useState('')
  const [oneTimeDuration, setOneTimeDuration] = useState('')
  const [oneTimeStart, setOneTimeStart] = useState('')
  const [loading, setLoading] = useState(false)
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [zip, setZip] = useState('')
  const [err, setErr] = useState('')
  const supabase = createClient()
  const router = useRouter()

  const subjectOptions = ['Math', 'Reading', 'Science', 'Writing', 'Other']
  const taskOptions = ['Laundry', 'Dishes', 'Vacuuming', 'Party help', 'Home refresh']
  const timeOptions = ['Morning', 'Midday', 'Afternoon', 'Evening']
  const dayOptions = ['Weekdays', 'Weekends']
  const frequencyOptions = ['Just once', 'A few times', 'Ongoing']
  const startTimes = ['9:00 AM','10:00 AM','11:00 AM','12:00 PM','1:00 PM','2:00 PM','3:00 PM','4:00 PM','5:00 PM','6:00 PM','7:00 PM']

  function toggle(arr: string[], setArr: any, val: string) {
    setArr(arr.includes(val) ? arr.filter(x => x !== val) : [...arr, val])
  }

  async function handleSave() {
    const digits = phone.replace(/\D/g, '')
    if (digits.length < 10 || digits.length > 11) return setErr('Please enter a 10-digit mobile number so your Pro can reach you about a visit.')
    if (address.trim().length < 8) return setErr('Please add your street address. It is shared with a Pro only after they confirm a visit.')
    if (zip && !/^\d{5}$/.test(zip.trim())) return setErr('ZIP code should be 5 digits.')
    setErr(''); setLoading(true)
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) { setLoading(false); return setErr('Please log in again.') }

    const { error: saveErr } = await supabase.from('profiles').update({
      phone: digits.slice(-10), address: address.trim(), zip: zip.trim() || null,
      needs_childcare: needsChildcare,
      num_kids: numKids ? parseInt(numKids) : null,
      kids_ages: kidsAges || null,
      needs_homework_help: needsHomework,
      homework_subjects: subjects.length > 0 ? subjects : null,
      homework_grade: grade || null,
      needs_house_help: needsHouse,
      house_tasks: tasks.length > 0 ? tasks : null,
      preferred_times: times.length > 0 ? times : null,
      preferred_days: days.length > 0 ? days : null,
      preferred_frequency: frequency || null,
      one_time_duration: oneTimeDuration || null,
      one_time_start: oneTimeStart || null,
    }).eq('id', user.id)

    if (saveErr) { setLoading(false); return setErr('We could not save your answers: ' + saveErr.message + '. Please try again.') }
    router.push('/dashboard')
  }

  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-4">
      <div className="bg-surface rounded-2xl p-8 shadow-sm border border-line w-full max-w-lg">
        {/* Progress */}
        <div className="flex gap-1 mb-8">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className={`h-1 flex-1 rounded-full ${i <= step ? 'bg-matcha' : 'bg-[#e8e0d5]'}`} />
          ))}
        </div>

        {step === 1 && (
          <>
            <h1 className="text-xl font-semibold text-ink mb-2">What do you need help with?</h1>
            <p className="text-muted text-sm mb-6">Select everything that applies. You can always update this later.</p>

            <div className="space-y-5">
              <div>
                <label className="flex items-center gap-3 font-medium">
                  <input type="checkbox" checked={needsChildcare} onChange={e => setNeedsChildcare(e.target.checked)} className="w-4 h-4" />
                  Childcare
                </label>
                {needsChildcare && (
                  <div className="ml-7 mt-3 space-y-3">
                    <div>
                      <label className="text-sm text-muted">Number of kids</label>
                      <select value={numKids} onChange={e => setNumKids(e.target.value)} className="w-full border border-line rounded-xl px-3 py-2.5 text-sm mt-1">
                        <option value="">Select</option>
                        <option value="1">1</option>
                        <option value="2">2</option>
                        <option value="3">3</option>
                        <option value="4">4+</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-sm text-muted">Ages (e.g. 3, 6, 9)</label>
                      <input value={kidsAges} onChange={e => setKidsAges(e.target.value)} placeholder="3, 6, 9" className="w-full border border-line rounded-xl px-3 py-2.5 text-sm mt-1" />
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                      <input type="checkbox" checked={needsHomework} onChange={e => setNeedsHomework(e.target.checked)} className="w-4 h-4" />
                      Homework help / tutoring
                    </label>
                    {needsHomework && (
                      <div className="ml-6 space-y-3">
                        <div>
                          <label className="text-sm text-muted">Subjects</label>
                          <div className="flex flex-wrap gap-2 mt-1">
                            {subjectOptions.map(s => (
                              <button key={s} type="button" onClick={() => toggle(subjects, setSubjects, s)} className={`px-3 py-1.5 rounded-full text-xs ${subjects.includes(s) ? 'bg-matcha text-matcha-foreground' : 'border border-line'}`}>
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="text-sm text-muted">Grade</label>
                          <input value={grade} onChange={e => setGrade(e.target.value)} placeholder="e.g. 3rd grade" className="w-full border border-line rounded-xl px-3 py-2 text-sm mt-1" />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <label className="flex items-center gap-3 font-medium">
                  <input type="checkbox" checked={needsHouse} onChange={e => setNeedsHouse(e.target.checked)} className="w-4 h-4" />
                  House help
                </label>
                {needsHouse && (
                  <div className="ml-7 mt-3 flex flex-wrap gap-2">
                    {taskOptions.map(t => (
                      <button key={t} type="button" onClick={() => toggle(tasks, setTasks, t)} className={`px-3 py-1.5 rounded-full text-xs ${tasks.includes(t) ? 'bg-matcha text-matcha-foreground' : 'border border-line'}`}>
                        {t}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <button onClick={() => setStep(2)} className="w-full bg-matcha text-matcha-foreground py-3 rounded-xl text-sm font-medium mt-8">
              Continue
            </button>
          </>
        )}

        {step === 2 && (
          <>
            <h1 className="text-xl font-semibold text-ink mb-2">When do you need help?</h1>
            <p className="text-muted text-sm mb-6">This helps match you with available Pros.</p>

            <div className="space-y-5">
              <div>
                <p className="text-sm text-muted mb-2">Time of day</p>
                <div className="flex flex-wrap gap-2">
                  {timeOptions.map(t => (
                    <button key={t} type="button" onClick={() => toggle(times, setTimes, t)} className={`px-4 py-2 rounded-full text-sm ${times.includes(t) ? 'bg-matcha text-matcha-foreground' : 'border border-line'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-sm text-muted mb-2">Days</p>
                <div className="flex flex-wrap gap-2">
                  {dayOptions.map(d => (
                    <button key={d} type="button" onClick={() => toggle(days, setDays, d)} className={`px-4 py-2 rounded-full text-sm ${days.includes(d) ? 'bg-matcha text-matcha-foreground' : 'border border-line'}`}>
                      {d}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-8">
              <button onClick={() => setStep(1)} className="flex-1 border border-line py-3 rounded-xl text-sm">Back</button>
              <button onClick={() => setStep(3)} className="flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl text-sm font-medium">Continue</button>
            </div>
          </>
        )}

        {step === 3 && (
          <>
            <h1 className="text-xl font-semibold text-ink mb-2">How often?</h1>
            <p className="text-muted text-sm mb-6">No long-term commitment required.</p>

            <div className="flex flex-wrap gap-2 mb-6">
              {frequencyOptions.map(f => (
                <button key={f} type="button" onClick={() => setFrequency(f)} className={`px-4 py-2.5 rounded-full text-sm ${frequency === f ? 'bg-matcha text-matcha-foreground' : 'border border-line'}`}>
                  {f}
                </button>
              ))}
            </div>

            {frequency === 'Just once' && (
              <div className="space-y-3 mb-6">
                <div>
                  <label className="text-sm text-muted">Duration</label>
                  <select value={oneTimeDuration} onChange={e => setOneTimeDuration(e.target.value)} className="w-full border border-line rounded-xl px-3 py-2.5 text-sm mt-1">
                    <option value="">Select</option>
                    <option value="1 hour">1 hour</option>
                    <option value="2 hours">2 hours</option>
                    <option value="3 hours">3 hours</option>
                    <option value="4 hours">4 hours</option>
                  </select>
                </div>
                <div>
                  <label className="text-sm text-muted">Start time</label>
                  <select value={oneTimeStart} onChange={e => setOneTimeStart(e.target.value)} className="w-full border border-line rounded-xl px-3 py-2.5 text-sm mt-1">
                    <option value="">Select</option>
                    {startTimes.map(t => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            <div className="flex gap-3 mt-8">
              <button onClick={() => setStep(2)} className="flex-1 border border-line py-3 rounded-xl text-sm">Back</button>
              <button onClick={() => setStep(4)} className="flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl text-sm font-medium">Continue</button>
            </div>
          </>
        )}

        {step === 4 && (
          <>
            <h1 className="text-xl font-semibold text-ink mb-2">Where do you need help?</h1>
            <p className="text-muted text-sm mb-6">So booking takes one tap. Your address is shared with a Pro only after they confirm a visit.</p>
            <div className="space-y-3 mb-6">
              <div>
                <label htmlFor="ph" className="text-sm text-muted">Mobile number</label>
                <input id="ph" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={e => setPhone(e.target.value)} placeholder="(916) 555-0123" className="w-full border border-line rounded-xl px-3 py-2.5 text-base mt-1" />
              </div>
              <div>
                <label htmlFor="ad" className="text-sm text-muted">Street address</label>
                <input id="ad" autoComplete="street-address" value={address} onChange={e => setAddress(e.target.value)} placeholder="123 Main St, Granite Bay, CA" className="w-full border border-line rounded-xl px-3 py-2.5 text-base mt-1" />
              </div>
              <div>
                <label htmlFor="zp" className="text-sm text-muted">ZIP code</label>
                <input id="zp" inputMode="numeric" autoComplete="postal-code" maxLength={5} value={zip} onChange={e => setZip(e.target.value.replace(/\D/g, ''))} placeholder="95746" className="w-full border border-line rounded-xl px-3 py-2.5 text-base mt-1" />
              </div>
            </div>
            {err && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-100 rounded-xl px-3 py-2 mb-4">{err}</p>}
            <div className="flex gap-3 mt-4">
              <button onClick={() => { setErr(''); setStep(3) }} className="flex-1 border border-line py-3 rounded-xl text-sm">Back</button>
              <button onClick={handleSave} disabled={loading} className="flex-1 bg-matcha text-matcha-foreground py-3 rounded-xl text-sm font-medium disabled:opacity-50">
                {loading ? 'Saving...' : 'Finish'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}