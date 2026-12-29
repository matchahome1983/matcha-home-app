export default function Loading() {
  return (
    <div className="max-w-6xl mx-auto space-y-5" aria-busy="true" aria-label="Loading Pros">
      <div className="skeleton h-14 w-full rounded-full" />
      <div className="flex gap-2">{[1, 2, 3, 4].map(i => <div key={i} className="skeleton h-10 w-28 rounded-full" />)}</div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">{[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="space-y-3"><div className="skeleton h-44" /><div className="skeleton h-5 w-2/3" /><div className="skeleton h-4 w-1/2" /></div>)}</div>
    </div>
  )
}
