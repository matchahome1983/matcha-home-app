import { redirect } from 'next/navigation'

// Old address. Pro onboarding now lives in one place.
export default function Page() { redirect('/onboarding') }
