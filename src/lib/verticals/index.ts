import type { VerticalConfig } from './types'
import { home } from './home'
import { barber } from './barber'
const all: Record<string, VerticalConfig> = { home, barber }
// One deployment = one vertical, chosen by an environment variable: NEXT_PUBLIC_VERTICAL=home
export const vertical: VerticalConfig = all[process.env.NEXT_PUBLIC_VERTICAL || 'home'] || home
export * from './types'
export * from './rules'
