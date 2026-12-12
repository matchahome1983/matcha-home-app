import { createClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import AddToCircleButton from './add-to-circle-button'
import AvailabilityCalendar from './availability-calendar'

export default async function ProProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()

  const { data: pro } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', id)
    .eq('role', 'pro')
    .single()

  if (!pro) notFound()

  const { data: services } = await supabase
    .from('pro_services')
    .select('services(name)')
    .eq('pro_id', pro.id)

  const { data: certs } = await supabase
    .from('pro_certifications')
    .select('certifications(name)')
    .eq('pro_id', pro.id)

  const { data: reviews } = await supabase.rpc('get_pro_reviews', { pro: pro.id })
  const { data: avgRating } = await supabase.rpc('get_average_rating', { pro_id: pro.id })

  const { data: availability } = await supabase
    .from('availability')
    .select('day_of_week, start_time, end_time')
    .eq('pro_id', pro.id)

  return (
    <div className="max-w-3xl mx-auto">
      <div className="bg-white rounded-2xl p-6 shadow-sm border border-[#f0ebe3] mb-6">
        <div className="flex items-start gap-4">
          <div className="w-20 h-20 rounded-full bg-[#f0f7ed] flex items-center justify-center text-2xl font-medium text-[#5c7d4e] overflow-hidden relative">
            {pro.avatar_url ? (
              <Image src={pro.avatar_url} alt={pro.full_name || ''} fill className="object-cover" />
            ) : (
              (pro.full_name || 'P').charAt(0)
            )}
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between">
              <div>
                <h1 className="text-2xl font-semibold">{pro.full_name}</h1>
                <p className="text-gray-600 mt-1">{pro.city || 'Local'}</p>
                {pro.hourly_rate && (
                  <p className="text-lg font-medium mt-1">${pro.hourly_rate}/hr</p>
                )}
                {pro.years_experience && (
                  <p className="text-sm text-gray-600 mt-1">{pro.years_experience}+ years of experience</p>
                )}
                {pro.families_helped && (
                  <p className="text-sm text-gray-600">Helped {pro.families_helped} families</p>
                )}
              </div>
              <AddToCircleButton proId={pro.id} />
            </div>

            {pro.bio && (
              <p className="text-gray-700 mt-4 text-sm leading-relaxed">{pro.bio}</p>
            )}

            {pro.available_now && (
              <div className="mt-4 inline-flex items-center gap-2 bg-green-100 text-green-800 text-sm px-3 py-1 rounded-full">
                <span className="w-2 h-2 bg-green-600 rounded-full"></span>
                Available Now
              </div>
            )}
          </div>
        </div>

        {pro.preferences && pro.preferences.length > 0 && (
          <div className="mt-6">
            <h3 className="text-sm font-medium mb-2">Can help with</h3>
            <div className="flex flex-wrap gap-2">
              {pro.preferences.map((pref: string) => (
                <span key={pref} className="text-xs bg-[#f0f7ed] text-[#5c7d4e] px-3 py-1 rounded-full">
                  {pref}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {services && services.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
          <h2 className="font-semibold mb-3">Services</h2>
          <div className="flex flex-wrap gap-2">
            {services.map((s: any) => (
              <span key={s.services.name} className="bg-[#f0f7ed] text-[#5c7d4e] text-sm px-3 py-1 rounded-full">
                {s.services.name}
              </span>
            ))}
          </div>
        </div>
      )}

      {certs && certs.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
          <h2 className="font-semibold mb-3">Certifications</h2>
          <div className="flex flex-wrap gap-2">
            {certs.map((c: any) => (
              <span key={c.certifications.name} className="bg-blue-50 text-blue-800 text-sm px-3 py-1 rounded-full">
                {c.certifications.name}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3] mb-6">
        <h2 className="font-semibold mb-4">Availability</h2>
        <AvailabilityCalendar
          proId={pro.id}
          availability={availability || []}
          availableNow={pro.available_now}
        />
      </div>

      {reviews && reviews.length > 0 && (
        <div className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
          <h2 className="font-semibold mb-4">Reviews</h2>
          {reviews.map((r: any, i: number) => (
            <div key={i} className="border-b last:border-0 py-3">
              <p className="font-medium">{r.rating}/5 — {r.reviewer_name}</p>
              {r.comment && <p className="text-sm text-gray-600 mt-1">{r.comment}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}