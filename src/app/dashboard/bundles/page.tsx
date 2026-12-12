'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const SERVICES = [
  'Childcare',
  'Parent Support',
  'House Refresh',
  'Laundry & Dishes',
  'Simple Meal Prep',
  'Errands',
  'Party Help',
  'Tutoring'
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
      <p className="text-gray-600 mb-6">
        Pick the help you need and we’ll find Pros who offer those services.
      </p>

      <div className="mb-6">
        <label className="block text-sm font-medium mb-1">Bundle name (optional)</label>
        <input
          type="text"
          placeholder="e.g. After School Reset"
          value={name}
          onChange={e => setName(e.target.value)}
          className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm"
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
                  ? 'bg-[#5c7d4e] text-white border-[#5c7d4e]'
                  : 'border-gray-300 text-gray-800'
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
        className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl font-medium disabled:opacity-50"
      >
        Find Pros for this bundle
      </button>

      {selected.length > 0 && (
        <p className="text-sm text-gray-500 mt-4 text-center">
          Looking for Pros who offer: {selected.join(', ')}
        </p>
      )}
    </div>
  )
}