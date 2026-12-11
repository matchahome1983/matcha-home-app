export type ThemeMode = "light" | "dark" | "system";
export type Theme = ThemeMode;
export type ResolvedTheme = "light" | "dark";

export const THEME_STORAGE_KEY = "matcha-theme";

export function isThemeMode(value: unknown): value is ThemeMode {
  return value === "light" || value === "dark" || value === "system";
}

export function resolveTheme(mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme {
  if (mode === "system") {
    return systemPrefersDark ? "dark" : "light";
  }
  return mode;
}

export function getStoredTheme(): ThemeMode {
  if (typeof window === "undefined") {
    return "system";
  }

  try {
    const match = document.cookie.match(new RegExp(`(?:^|; )${THEME_STORAGE_KEY}=([^;]*)`));
    const cookieVal = match ? decodeURIComponent(match[1]) : null;
    if (isThemeMode(cookieVal)) {
      return cookieVal;
    }
  } catch {
    // Ignore cookie read errors
  }

  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemeMode(stored)) {
      return stored;
    }
  } catch {
    // Ignore storage read errors
  }

  return "system";
}

export function applyThemeToDocument(mode: ThemeMode): ResolvedTheme {
  if (typeof document === "undefined") {
    return mode === "dark" ? "dark" : "light";
  }

  const systemPrefersDark =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-color-scheme: dark)").matches;

  const resolved = resolveTheme(mode, systemPrefersDark);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.classList.toggle("dark", resolved === "dark");
  return resolved;
}

export function persistThemeMode(mode: ThemeMode): void {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode);
  } catch {
    // Ignore storage access errors (e.g., restricted privacy modes)
  }

  try {
    document.cookie = `${THEME_STORAGE_KEY}=${encodeURIComponent(mode)}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

export function applyTheme(mode: ThemeMode): ResolvedTheme {
  persistThemeMode(mode);
  return applyThemeToDocument(mode);
}

export const THEME_INIT = `(() => {
  try {
    const key = ${JSON.stringify(THEME_STORAGE_KEY)};
    const match = document.cookie.match(new RegExp('(?:^|; )' + key + '=([^;]*)'));
    const cookieVal = match ? decodeURIComponent(match[1]) : null;
    const stored = cookieVal || window.localStorage.getItem(key) || 'system';
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const resolved = stored === 'dark' || (stored === 'system' && prefersDark) ? 'dark' : 'light';
    const root = document.documentElement;
    root.dataset.theme = resolved;
    root.classList.toggle('dark', resolved === 'dark');
  } catch (_) {}
})();`;