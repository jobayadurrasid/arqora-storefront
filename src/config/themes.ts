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
export const THEME_STORAGE_KEY = 'arqora_theme'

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

export function resolveInitialTheme(configuredTheme?: string): ThemeId {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY)
    if (isValidTheme(saved)) {
      return saved
    }
  } catch {
    // Ignore storage access errors
  }

  if (isValidTheme(configuredTheme)) {
    return configuredTheme
  }

  return DEFAULT_THEME
}

export function applyThemeToDocument(theme: ThemeId): void {
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-theme', theme)
  }
}
