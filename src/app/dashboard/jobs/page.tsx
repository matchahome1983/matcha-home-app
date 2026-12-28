import { createClient } from '@/lib/supabase/server'
import { getPeople } from '@/lib/people'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import ApplyButton from './apply-button'

export default async function JobsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: profile } = await supabase.from('profiles').select('role').eq('id', user.id).single()
  const isPro = profile?.role === 'pro'

  const { data: jobsRaw } = await supabase
    .from('job_posts')
    .select('*')
    .eq('status', 'open')
    .order('created_at', { ascending: false })
  const people = await getPeople(supabase, (jobsRaw || []).map((j: any) => j.client_id))
  const jobs = (jobsRaw || []).map((j: any) => ({ ...j, client: people[j.client_id] ? { full_name: people[j.client_id].full_name } : null }))

  let applicationCounts: Record<string, number> = {}
  if (!isPro && jobs) {
    const jobIds = jobs.map(j => j.id)
    const { data: apps } = await supabase
      .from('job_applications')
      .select('job_id')
      .in('job_id', jobIds)
    apps?.forEach(a => {
      applicationCounts[a.job_id] = (applicationCounts[a.job_id] || 0) + 1
    })
  }

  return (
    <div className="max-w-3xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-semibold text-ink">Open Jobs</h1>
        <div className="flex gap-2">
          {!isPro && (
            <>
              <Link href="/dashboard/jobs/new" className="text-sm bg-matcha text-matcha-foreground px-4 py-2.5 rounded-xl font-medium">
                Post a job
              </Link>
              <Link href="/dashboard/jobs/applications" className="text-sm border border-line text-ink px-4 py-2.5 rounded-xl font-medium hover:bg-surface-subtle">
                View applications
              </Link>
            </>
          )}
        </div>
      </div>

      {jobs && jobs.length > 0 ? (
        <div className="space-y-3">
          {jobs.map((job: any) => (
            <div key={job.id} className="bg-surface rounded-xl p-5 shadow-sm border border-line">
              <p className="font-medium text-ink">{job.title}</p>
              <p className="text-sm text-muted mt-1">{job.description}</p>
              <p className="text-sm text-muted mt-2">
                Preferred: {job.preferred_date || 'Flexible'} at {job.preferred_time || 'any time'} · {job.duration_hours} hrs
              </p>
              <p className="text-xs text-muted mt-1">Posted by {job.client?.full_name}</p>
              {!isPro && applicationCounts[job.id] !== undefined && (
                <p className="text-xs text-matcha mt-1">{applicationCounts[job.id]} application{applicationCounts[job.id] !== 1 ? 's' : ''}</p>
              )}
              {isPro && (
                <div className="mt-3 flex gap-2">
                  <ApplyButton jobId={job.id} />
                  <Link
                    href={`/dashboard/messages/${job.client_id}`}
                    className="text-sm border border-line text-ink px-4 py-2 rounded-xl font-medium hover:bg-surface-subtle"
                  >
                    Message
                  </Link>
                </div>
              )}
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted">No open jobs right now.</p>
      )}
    </div>
  )
}