'use client'

import { useState } from 'react'
import { useParams } from 'next/navigation'

const checklists: Record<string, string[]> = {
  childcare: ['Snack prepared', 'Homework started', 'Kids settled', 'Tidy up'],
  'parent support': ['Conversation', 'Light meal', 'Companionship', 'Notes for family'],
  household: ['Dishes done', 'Surfaces wiped', 'Laundry folded', 'Trash out'],
  errands: ['Items picked up', 'Receipt saved', 'Delivered'],
}

export default function ChecklistPage() {
  const { id } = useParams()
  const [checked, setChecked] = useState<string[]>([])
  const items = checklists['household']

  function toggle(item: string) {
    setChecked(prev => prev.includes(item) ? prev.filter(i => i !== item) : [...prev, item])
  }

  return (
    <div className="max-w-md mx-auto bg-white p-6 rounded-2xl border">
      <h1 className="text-xl font-semibold mb-4">Job checklist</h1>
      <p className="text-sm text-gray-500 mb-4">Booking {id}</p>
      {items.map(item => (
        <label key={item} className="flex items-center gap-3 py-3 border-b cursor-pointer">
          <input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} />
          <span>{item}</span>
        </label>
      ))}
      <p className="text-sm text-gray-500 mt-4">{checked.length} / {items.length} completed</p>
    </div>
  )
}