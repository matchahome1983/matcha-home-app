export type Theme = 'light' | 'dark' | 'system'

// Runs in <head> before the page paints. Sets BOTH the data-theme attribute (used by the stylesheet)
// and the "dark" class (used by any dark: classes), so every page agrees.
export const THEME_INIT =
  "(function(){try{var t=localStorage.getItem('theme')||'system';var d=t==='dark'||(t==='system'&&matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.dataset.theme=d?'dark':'light';r.classList.toggle('dark',d)}catch(e){}})()"

export function getStoredTheme(): Theme {
  try { return (localStorage.getItem('theme') as Theme) || 'system' } catch { return 'system' }
}

export function applyTheme(t: Theme) {
  try { localStorage.setItem('theme', t) } catch {}
  const dark = t === 'dark' || (t === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
  const r = document.documentElement
  r.dataset.theme = dark ? 'dark' : 'light'
  r.classList.toggle('dark', dark)
}
