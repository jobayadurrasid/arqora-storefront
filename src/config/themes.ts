export type ThemeId = 'classic' | 'midnight' | 'sand' | 'forest' | 'ocean'

export interface ThemeDefinition {
  id: ThemeId
  label: string
  description: string
  preview: {
    primary: string
    secondary: string
    action: string
  }
}

export const DEFAULT_THEME: ThemeId = 'classic'
// Last theme received from the server, so reloads don't flash the default.
// Also read by the inline script in index.html.
// Not the old 'arqora_theme' key, which held each visitor's personal choice.
const THEME_CACHE_KEY = 'arqora_store_theme'

export const THEMES: ThemeDefinition[] = [
  {
    id: 'classic',
    label: 'Classic',
    description: 'Cool White, Navy & Burnt Orange',
    preview: { primary: '#f6f7f9', secondary: '#12203a', action: '#b94204' },
  },
  {
    id: 'midnight',
    label: 'Midnight',
    description: 'Dark Charcoal & Amber',
    preview: { primary: '#0d1017', secondary: '#eef1f6', action: '#f59a23' },
  },
  {
    id: 'sand',
    label: 'Warm Sand',
    description: 'Cream, Espresso & Bronze',
    preview: { primary: '#f7f4ef', secondary: '#2a211b', action: '#a84a0b' },
  },
  {
    id: 'forest',
    label: 'Forest',
    description: 'Mint White, Pine & Emerald',
    preview: { primary: '#f5f8f6', secondary: '#14261c', action: '#167039' },
  },
  {
    id: 'ocean',
    label: 'Ocean',
    description: 'Slate White, Navy & Cobalt',
    preview: { primary: '#f5f8fc', secondary: '#0f1d33', action: '#1d5bd8' },
  },
]

export function isValidTheme(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEMES.some((t) => t.id === value)
}

/** Picks the store theme: saved on the server, else last known, else `VITE_THEME`. */
export function resolveInitialTheme(
  configuredTheme?: string,
  storeTheme: unknown = readCachedStoreTheme()
): ThemeId {
  if (isValidTheme(storeTheme)) {
    return storeTheme
  }

  if (isValidTheme(configuredTheme)) {
    return configuredTheme
  }

  return DEFAULT_THEME
}

export function hasCachedStoreTheme(): boolean {
  return isValidTheme(readCachedStoreTheme())
}

function readCachedStoreTheme(): string | null {
  try {
    return localStorage.getItem(THEME_CACHE_KEY)
  } catch {
    return null
  }
}

export function cacheStoreTheme(theme: ThemeId): void {
  try {
    localStorage.setItem(THEME_CACHE_KEY, theme)
  } catch {
    // Ignore storage access errors
  }
}

export function applyThemeToDocument(theme: ThemeId): void {
  if (typeof document === 'undefined') return

  const root = document.documentElement
  if (root.getAttribute('data-theme') === theme) return

  // Without this, elements with color transitions fade behind the rest of the page
  const style = document.createElement('style')
  style.textContent = '*,::before,::after{transition:none!important}'
  document.head.appendChild(style)
  root.setAttribute('data-theme', theme)
  // Commit the new colors before transitions come back
  void window.getComputedStyle(document.body).color
  window.setTimeout(() => style.remove(), 1)
}
