'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function NewJobPage() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [service, setService] = useState('Childcare')
  const [location, setLocation] = useState('')
  const [hours, setHours] = useState('3')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('bookings').insert({
      client_id: user.id,
      status: 'pending',
      notes: `${title}\n\n${description}`,
      start_time: new Date().toISOString(),
      family_notes: `Service: ${service} · Location: ${location} · ~${hours} hours`,
    })

    setLoading(false)
    router.push('/dashboard/bookings')
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Create an ad</h1>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">Title</label>
          <input
            value={title}
            onChange={e => setTitle(e.target.value)}
            placeholder="e.g. Help needed for aging parents"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Description</label>
          <textarea
            value={description}
            onChange={e => setDescription(e.target.value)}
            placeholder="Tell Pros what you need..."
            rows={4}
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Service</label>
          <select
            value={service}
            onChange={e => setService(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm"
          >
            <option>Childcare</option>
            <option>Parent Support</option>
            <option>House Refresh</option>
            <option>Laundry & Dishes</option>
            <option>Simple Meal Prep</option>
            <option>Errands</option>
            <option>Party Help</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Location</label>
          <input
            value={location}
            onChange={e => setLocation(e.target.value)}
            placeholder="Granite Bay"
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">Estimated hours</label>
          <select
            value={hours}
            onChange={e => setHours(e.target.value)}
            className="w-full border border-gray-300 rounded-xl px-4 py-3 text-sm"
          >
            {[1,2,3,4,5,6,7,8].map(h => (
              <option key={h} value={h}>{h} hours</option>
            ))}
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-[#5c7d4e] text-white py-3 rounded-xl font-medium disabled:opacity-50"
        >
          {loading ? 'Posting…' : 'Post ad'}
        </button>
      </form>
    </div>
  )
}