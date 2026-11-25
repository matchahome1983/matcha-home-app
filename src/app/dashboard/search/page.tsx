import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function SearchPage() {
  const supabase = await createClient()

  const { data: pros } = await supabase
    .from('profiles')
    .select('id, full_name, city, hourly_rate, available_now, avatar_url, bio')
    .eq('role', 'pro')
    .order('available_now', { ascending: false })

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-6">Find Pros</h1>

      <div className="space-y-4">
        {pros?.map(pro => (
          <div key={pro.id} className="bg-white rounded-2xl p-5 shadow-sm border border-[#f0ebe3]">
            <div className="flex gap-4">
              <div className="w-16 h-16 rounded-full bg-[#f0f7ed] flex items-center justify-center text-xl font-medium text-[#5c7d4e] overflow-hidden shrink-0">
                {pro.avatar_url ? (
                  <img src={pro.avatar_url} alt="" className="w-full h-full object-cover" />
                ) : (
                  (pro.full_name || 'P').charAt(0)
                )}
              </div>
              <div className="flex-1">
                <Link href={`/dashboard/pro/${pro.id}`} className="font-semibold text-lg hover:underline">
                  {pro.full_name}
                </Link>
                <p className="text-sm text-gray-500">{pro.city}</p>
                {pro.hourly_rate && <p className="text-sm font-medium">${pro.hourly_rate}/hr</p>}
                {pro.bio && <p className="text-sm text-gray-600 mt-1 line-clamp-2">{pro.bio}</p>}
              </div>
            </div>

            {pro.available_now && (
              <div className="mt-4 pt-4 border-t flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-green-700">Available Now</p>
                  <p className="text-xs text-gray-500">Estimated arrival 30–45 min</p>
                </div>
                <Link
                  href={`/dashboard/book?proId=${pro.id}&now=1`}
                  className="bg-green-600 hover:bg-green-700 text-white text-sm px-4 py-2 rounded-lg font-medium"
                >
                  Book Now
                </Link>
              </div>
            )}

            <div className="mt-3">
              <Link href={`/dashboard/pro/${pro.id}`} className="text-sm text-[#5c7d4e] font-medium">
                View availability →
              </Link>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}