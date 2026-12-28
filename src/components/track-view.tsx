'use client'
import { useEffect } from 'react'
import { addRecent } from '@/lib/recent'
// Remembers that this browser looked at a Pro. Renders nothing.
export default function TrackView({ id }: { id: string }) { useEffect(() => addRecent(id), [id]); return null }
