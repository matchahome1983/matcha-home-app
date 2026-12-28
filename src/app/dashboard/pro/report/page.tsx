'use client'
import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export default function ProReport() {
  const [year, setYear] = useState(new Date().getFullYear())
  const [rows, setRows] = useState<any[]>([])
  useEffect(() => { createClient().rpc('pro_report', { p_year: year }).then(({ data }) => setRows(data || [])) }, [year])
  const sum = (k: string) => rows.reduce((s, r) => s + Number(r[k] || 0), 0)
  const max = Math.max(1, ...rows.map((r) => r.completed))
  function csv() {
    const lines = ['Month,Completed,Cancelled,Unique families,Booked total', ...rows.map((r) => [MONTHS[r.month - 1], r.completed, r.cancelled, r.unique_families, r.booked_total].join(','))]
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' })); a.download = `matcha-home-report-${year}.csv`; a.click()
  }
  return (
    <div className="max-w-2xl mx-auto p-4">
      <div className="flex items-center justify-between"><h1 className="text-2xl font-semibold">Your year</h1>
        <select value={year} onChange={(e) => setYear(+e.target.value)} className="border border-line rounded-lg px-2 py-1 bg-surface text-sm" aria-label="Year">{[0, 1, 2].map((i) => { const y = new Date().getFullYear() - i; return <option key={y}>{y}</option> })}</select></div>
      <div className="grid grid-cols-3 gap-3 my-4 text-center">
        <div className="bg-surface border border-line rounded-xl p-3"><div className="text-xs text-muted">Completed</div><div className="text-xl font-semibold">{sum('completed')}</div></div>
        <div className="bg-surface border border-line rounded-xl p-3"><div className="text-xs text-muted">Cancelled</div><div className="text-xl font-semibold">{sum('cancelled')}</div></div>
        <div className="bg-surface border border-line rounded-xl p-3"><div className="text-xs text-muted">Booked total</div><div className="text-xl font-semibold">${sum('booked_total').toLocaleString()}</div></div>
      </div>
      <ul className="space-y-1.5" aria-label="Completed jobs by month">{rows.map((r) => (
        <li key={r.month} className="flex items-center gap-3 text-sm"><span className="w-8 text-muted">{MONTHS[r.month - 1]}</span>
          <span className="h-3 bg-matcha rounded-full" style={{ width: `${(r.completed / max) * 100}%`, minWidth: r.completed ? '4px' : 0 }} /><span>{r.completed}</span></li>))}</ul>
      <button onClick={csv} className="mt-5 border border-matcha text-matcha-strong rounded-full px-5 py-2 text-sm font-semibold">Download CSV</button>
      <p className="text-xs text-muted mt-3">Booked totals are what was booked, not payments. You are responsible for your own taxes; ask a tax professional.</p>
    </div>
  )
}
