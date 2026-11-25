import { createClient } from '@/lib/supabase/server'
import Link from 'next/link'

export default async function DashboardPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  const { data: availableNow } = await supabase
    .from('profiles')
    .select('id, full_name, city, hourly_rate, avatar_url')
    .eq('role', 'pro')
    .eq('available_now', true)
    .limit(6)

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-semibold mb-2">Dashboard</h1>
      <p className="text-gray-500 mb-8">Find help or manage your bookings.</p>

      {availableNow && availableNow.length > 0 && (
        <div className="mb-10">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">Available Now</h2>
            <Link href="/dashboard/search" className="text-sm text-[#5c7d4e]">View all</Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {availableNow.map(pro => (
              <div key={pro.id} className="bg-white rounded-2xl p-4 border border-[#f0ebe3] shadow-sm">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-[#f0f7ed] flex items-center justify-center text-[#5c7d4e] font-medium">
                    {(pro.full_name || 'P').charAt(0)}
                  </div>
                  <div>
                    <p className="font-medium">{pro.full_name}</p>
                    <p className="text-sm text-gray-500">{pro.city}</p>
                  </div>
                </div>
                <Link
                  href={`/dashboard/book?proId=${pro.id}&now=1`}
                  className="mt-3 block text-center bg-green-600 text-white text-sm py-2 rounded-lg font-medium"
                >
                  Book Now · ~30–45 min
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4">
        <Link href="/dashboard/search" className="bg-white rounded-2xl p-6 border border-[#f0ebe3] text-center hover:bg-gray-50">
          <p className="font-medium">Find Pros</p>
          <p className="text-sm text-gray-500">Browse available help</p>
        </Link>
        <Link href="/dashboard/bookings" className="bg-white rounded-2xl p-6 border border-[#f0ebe3] text-center hover:bg-gray-50">
          <p className="font-medium">My Bookings</p>
          <p className="text-sm text-gray-500">View upcoming</p>
        </Link>
      </div>
    </div>
  )
}