export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto grid gap-6 lg:grid-cols-[1fr_400px]" aria-busy="true" aria-label="Loading profile">
      <div className="space-y-4"><div className="skeleton h-40" /><div className="skeleton h-28" /><div className="skeleton h-56" /></div>
      <div className="skeleton h-96" />
    </div>
  )
}
