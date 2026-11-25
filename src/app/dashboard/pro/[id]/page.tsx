import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import AvailabilityCalendar from './availability-calendar'

export default async function ProProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: pro } = await supabase.from('profiles').select('*').eq('id', id).eq('role', 'pro').single()
  if (!pro) notFound()

  const { data: availability } = await supabase.from('availability').select('day_of_week, start_time, end_time').eq('pro_id', pro.id)
  const { data: certs } = await supabase.from('pro_certifications').select('certifications(name)').eq('pro_id', pro.id)
  const certNames = certs?.map((c: any) => c.certifications.name) || []

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <AvailabilityCalendar
        proId={pro.id}
        availability={availability || []}
        availableNow={!!pro.available_now}
        city={pro.city}
        fullName={pro.full_name}
        bio={pro.bio}
        hourlyRate={pro.hourly_rate}
        certs={certNames}
      />
    </div>
  )
}