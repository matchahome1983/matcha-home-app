'use client'
// Pros this person looked at recently, so they can get back to them. Stored in this browser only.
const KEY = 'mh_recent'
export function getRecent(): string[] { try { return JSON.parse(localStorage.getItem(KEY) || '[]').filter((x: any) => typeof x === 'string') } catch { return [] } }
export function addRecent(id: string) { try { localStorage.setItem(KEY, JSON.stringify([id, ...getRecent().filter(x => x !== id)].slice(0, 8))) } catch {} }
