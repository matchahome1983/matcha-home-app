'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'

export default function NewJobPage() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [hours, setHours] = useState('2')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) {
      setLoading(false)
      return
    }

    const { error } = await supabase.from('jobs').insert({
      client_id: user.id,
      title,
      description,
      hours: Number(hours),
      status: 'open'
    })

    setLoading(false)
    if (error) alert(error.message)
    else router.push('/dashboard')
  }

  return (
    <div className="max-w-xl mx-auto">
      <h1 className="text-2xl font-semibold mb-6">Post a job</h1>
      <form onSubmit={handleSubmit} className="bg-white border rounded-2xl p-6 space-y-4">
        <input
          value={title}
          onChange={e => setTitle(e.target.value)}
          placeholder="Job title"
          className="w-full border rounded-xl p-3"
          required
        />
        <textarea
          value={description}
          onChange={e => setDescription(e.target.value)}
          placeholder="Description"
          className="w-full border rounded-xl p-3"
          rows={4}
        />
        <input
          type="number"
          value={hours}
          onChange={e => setHours(e.target.value)}
          placeholder="Hours"
          className="w-full border rounded-xl p-3"
          min="1"
        />
        <button
          type="submit"
          disabled={loading}
          className="bg-[#5c7d4e] text-white px-6 py-3 rounded-xl disabled:opacity-50"
        >
          {loading ? 'Posting…' : 'Post job'}
        </button>
      </form>
    </div>
  )
}