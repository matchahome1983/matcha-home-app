import { redirect } from 'next/navigation'

// The review queue moved to Pro approvals.
export default function Page() { redirect('/dashboard/admin/pro-queue') }
