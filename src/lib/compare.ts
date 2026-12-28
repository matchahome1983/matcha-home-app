'use client'
// Up to three Pros picked for side-by-side comparison. Kept in this browser tab only.
export const MAX_COMPARE = 3
const KEY = 'mh_compare'
export function getCompare(): string[] {
  try { return JSON.parse(sessionStorage.getItem(KEY) || '[]').filter((x: any) => typeof x === 'string').slice(0, MAX_COMPARE) } catch { return [] }
}
export function setCompare(ids: string[]) {
  try { sessionStorage.setItem(KEY, JSON.stringify(ids.slice(0, MAX_COMPARE))) } catch {}
  window.dispatchEvent(new Event('matcha:compare'))
}
export function toggleCompare(id: string): boolean {
  const cur = getCompare()
  if (cur.includes(id)) { setCompare(cur.filter(x => x !== id)); return false }
  if (cur.length >= MAX_COMPARE) return false
  setCompare([...cur, id]); return true
}
