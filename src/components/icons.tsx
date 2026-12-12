// Small inline icon set (no extra packages).
type P = { className?: string; filled?: boolean }
const base = { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
export const IconSearch = ({ className }: P) => <svg {...base} className={className}><circle cx="11" cy="11" r="7" /><path d="m21 21-4.3-4.3" /></svg>
export const IconHeart = ({ className, filled }: P) => <svg {...base} className={className} fill={filled ? 'currentColor' : 'none'}><path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z" /></svg>
export const IconStar = ({ className }: P) => <svg {...base} className={className} fill="currentColor" strokeWidth={1}><path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z" /></svg>
export const IconClock = ({ className }: P) => <svg {...base} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
export const IconPin = ({ className }: P) => <svg {...base} className={className}><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 0 1 16 0z" /><circle cx="12" cy="10" r="3" /></svg>
export const IconChat = ({ className }: P) => <svg {...base} className={className}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
export const IconBell = ({ className }: P) => <svg {...base} className={className}><path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" /><path d="M13.7 21a2 2 0 0 1-3.4 0" /></svg>
export const IconCalendar = ({ className }: P) => <svg {...base} className={className}><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>
export const IconHome = ({ className }: P) => <svg {...base} className={className}><path d="m3 11 9-8 9 8" /><path d="M5 10v10h14V10" /></svg>
export const IconUsers = ({ className }: P) => <svg {...base} className={className}><path d="M17 21v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M21 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" /></svg>
export const IconCheck = ({ className }: P) => <svg {...base} className={className}><path d="m5 12 5 5L20 7" /></svg>
export const IconChevron = ({ className }: P) => <svg {...base} className={className}><path d="m9 6 6 6-6 6" /></svg>
