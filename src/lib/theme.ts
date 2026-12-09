export type Theme = 'light' | 'dark' | 'system'

// Runs in <head> before the page paints, so there is no light flash in dark mode.
export const THEME_INIT =
  "(function(){try{var t=localStorage.getItem('theme')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})()"

export function getStoredTheme(): Theme {
  try { return (localStorage.getItem('theme') as Theme) || 'system' } catch { return 'system' }
}

export function applyTheme(t: Theme) {
  try { localStorage.setItem('theme', t) } catch {}
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  document.documentElement.dataset.theme = dark ? 'dark' : 'light'
}
