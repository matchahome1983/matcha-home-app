'use client'

import { SERVICES } from '@/lib/services'
import { useState } from 'react'
import { useRouter } from 'next/navigation'


const PRESETS: [string, string[]][] = [
  ['After-School Reset', ['Childcare', 'House Refresh']],
  ['Date Night Plus', ['Childcare', 'Simple Meal Prep', 'Laundry & Dishes']],
  ['Sunday Reset', ['Laundry & Dishes', 'Simple Meal Prep', 'House Refresh']],
  ['Party Helper', ['Party Help', 'Childcare']],
  ['Pet Parent Combo', ['Pet Sitting', 'Dog Walking', 'Doo-Doo Duty']],
  ['Vacation Watch', ['House Sitting', 'Pet Sitting', 'Trash Can Service']],
  ['Curb and Yard', ['Trash Can Service', 'Doo-Doo Duty']],
  ['Restful Night', ['Overnight Care', 'Simple Meal Prep']],
]

export default function BundlesPage() {
  const [selected, setSelected] = useState<string[]>([])
  const [name, setName] = useState('')
  const router = useRouter()

  function toggle(service: string) {
    setSelected(prev =>
      prev.includes(service)
        ? prev.filter(s => s !== service)
        : [...prev, service]
    )
  }

  function findPros() {
    if (selected.length === 0) return
    const params = new URLSearchParams()
    params.set('services', selected.join(','))
    if (name.trim()) params.set('bundle', name.trim())
    router.push(`/dashboard/search?${params.toString()}`)
  }

  return (
    <div className="max-w-2xl mx-auto">
      <h1 className="text-2xl font-semibold mb-2">Create a Bundle</h1>
      <p className="text-muted mb-6">
        Pick the help you need and we’ll find Pros who offer those services.
      </p>

      <p className="text-sm font-medium mb-3">Popular bundles</p>
      <div className="grid sm:grid-cols-2 gap-3 mb-6">
        {PRESETS.map(([title, list]) => (
          <button key={title} type="button" onClick={() => { setName(title); setSelected(list) }} aria-pressed={name === title}
            className={`text-left rounded-2xl border p-4 ${name === title ? 'border-matcha bg-sage-soft' : 'border-line bg-surface'}`}>
            <span className="block font-semibold text-sm">{title}</span>
            <span className="block text-xs text-muted mt-1">{list.join(', ')}</span>
          </button>
        ))}
      </div>

      <div className="mb-6">
        <label className="block text-sm font-medium mb-1">Bundle name (optional)</label>
        <input
          type="text"
          placeholder="e.g. After School Reset"
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full border border-line rounded-xl px-4 py-3 text-sm"
        />
      </div>

      <div className="mb-8">
        <p className="text-sm font-medium mb-3">Select services</p>
        <div className="flex flex-wrap gap-2">
          {SERVICES.map(service => (
            <button
              key={service}
              onClick={() => toggle(service)}
              className={`px-4 py-2.5 rounded-full text-sm border min-h-[44px] ${
                selected.includes(service)
                  ? 'bg-matcha text-white border-matcha'
                  : 'border-line text-ink'
              }`}
            >
              {service}
            </button>
          ))}
        </div>
      </div>

      <button
        onClick={findPros}
        disabled={selected.length === 0}
        className="w-full bg-matcha text-matcha-foreground py-3 rounded-xl font-medium disabled:opacity-50"
      >
        Find Pros for this bundle
      </button>

      {selected.length > 0 && (
        <p className="text-sm text-muted mt-4 text-center">
          Looking for Pros who offer: {selected.join(', ')}
        </p>
      )}
    </div>
  )
}