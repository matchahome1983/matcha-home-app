'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import Link from 'next/link'

export default function AdminUsersPage() {
  const [users, setUsers] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const supabase = createClient()
    async function load() {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const { data: me } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single()

      if (me?.role !== 'admin') {
        window.location.href = '/dashboard'
        return
      }

      const { data } = await supabase
        .from('profiles')
        .select('id, full_name, email, role, city, hourly_rate, available_now')
        .order('full_name')

      setUsers(data || [])
      setLoading(false)
    }
    load()
  }, [])

  const filtered = users.filter(u =>
    (u.full_name || '').toLowerCase().includes(search.toLowerCase()) ||
    (u.email || '').toLowerCase().includes(search.toLowerCase())
  )

  if (loading) return <div className="p-8">Loading users…</div>

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-semibold mb-6">Admin — All Users</h1>
      <input
        type="text"
        placeholder="Search by name or email"
        value={search}
        onChange={e => setSearch(e.target.value)}
        className="w-full border rounded-xl px-4 py-3 mb-6"
      />
      <div className="space-y-3">
        {filtered.map(u => (
          <Link
            key={u.id}
            href={`/dashboard/admin/users/${u.id}`}
            className="block bg-surface border rounded-xl p-4 hover:border-matcha transition"
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="font-medium">{u.full_name || 'Unnamed'}</p>
                <p className="text-sm text-muted">{u.email}</p>
              </div>
              <div className="text-right text-sm">
                <span className="capitalize px-2 py-1 rounded-full bg-surface-subtle">{u.role}</span>
                {u.available_now && <span className="ml-2 text-green-600">Available now</span>}
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  )
}