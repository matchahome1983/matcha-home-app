'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'

export default function AvailableNowToggle({
  initialValue,
  proId,
}: {
  initialValue: boolean
  proId: string
}) {
  const [on, setOn] = useState(initialValue)
  const [showModal, setShowModal] = useState(false)
  const [saving, setSaving] = useState(false)
  const supabase = createClient()

  async function handleToggle() {
    if (!on) {
      setShowModal(true)
      return
    }
    // Turning off
    setSaving(true)
    await supabase
      .from('profiles')
      .update({ available_now: false })
      .eq('id', proId)
    setOn(false)
    setSaving(false)
  }

  async function confirmLocation() {
    setSaving(true)
    if (!navigator.geolocation) {
      await supabase.from('profiles').update({ available_now: true }).eq('id', proId)
      setOn(true)
      setShowModal(false)
      setSaving(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        await supabase.from('profiles').update({
          available_now: true,
          approx_lat: Math.round(pos.coords.latitude * 100) / 100,
          approx_lng: Math.round(pos.coords.longitude * 100) / 100,
          approx_location_updated_at: new Date().toISOString(),
        }).eq('id', proId)

        setOn(true)
        setShowModal(false)
        setSaving(false)
      },
      async () => {
        // Denied or failed — still allow Available Now without precise ETA
        await supabase.from('profiles').update({ available_now: true }).eq('id', proId)
        setOn(true)
        setShowModal(false)
        setSaving(false)
      },
      { enableHighAccuracy: false, timeout: 10000 }
    )
  }

  return (
    <>
      <button
        onClick={handleToggle}
        disabled={saving}
        className={`px-5 py-2.5 rounded-full font-medium text-sm transition ${
          on
            ? 'bg-matcha text-white'
            : 'bg-surface-subtle text-ink hover:bg-surface-subtle'
        }`}
      >
        {on ? 'Available Now • On' : 'Available Now • Off'}
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-surface rounded-2xl p-6 max-w-sm w-full shadow-xl">
            <h3 className="font-semibold text-lg mb-2">Confirm approximate location</h3>
            <p className="text-sm text-muted mb-5">
              This helps families see a more accurate arrival time. Your exact location is never shared.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 border border-line rounded-xl py-2.5 text-sm"
              >
                Cancel
              </button>
              <button
                onClick={confirmLocation}
                disabled={saving}
                className="flex-1 bg-matcha text-matcha-foreground rounded-xl py-2.5 text-sm font-medium disabled:opacity-50"
              >
                {saving ? 'Confirming…' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}