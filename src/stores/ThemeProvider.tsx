import { useState, useEffect, useLayoutEffect, useCallback, useRef, type ReactNode } from 'react'
import config from '@/config/config'
import {
  THEMES,
  applyThemeToDocument,
  cacheStoreTheme,
  hasCachedStoreTheme,
  resolveInitialTheme,
  type ThemeId,
} from '@/config/themes'
import { settingsApi } from '@/features/settings/api/settings.api'
import { ThemeContext } from './themeContextDef'

// Longest a first-time visitor waits for the store theme before seeing the default
const FIRST_LOAD_TIMEOUT_MS = 1500

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(() =>
    resolveInitialTheme(config.app.theme)
  )
  // With no cached theme, hold the page back instead of flashing the default
  const [isReady, setIsReady] = useState(hasCachedStoreTheme)
  const initialLoad = useRef<AbortController | null>(null)

  useLayoutEffect(() => {
    applyThemeToDocument(theme)
  }, [theme])

  // Everyone sees the theme the admin saved on the server
  useEffect(() => {
    const controller = new AbortController()
    initialLoad.current = controller
    const timer = window.setTimeout(() => setIsReady(true), FIRST_LOAD_TIMEOUT_MS)

    settingsApi
      .getTheme(controller.signal)
      .then(({ theme: saved }) => {
        if (controller.signal.aborted) return
        const next = resolveInitialTheme(config.app.theme, saved)
        cacheStoreTheme(next)
        setThemeState(next)
      })
      .catch(() => {
        // Keep the last known theme when the server can't be reached
      })
      .finally(() => {
        if (!controller.signal.aborted) setIsReady(true)
      })

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [])

  const setTheme = useCallback(async (next: ThemeId) => {
    await settingsApi.updateTheme(next)
    // A slow initial load must not overwrite the theme that was just saved
    initialLoad.current?.abort()
    cacheStoreTheme(next)
    setThemeState(next)
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, themes: THEMES, setTheme }}>
      {isReady ? children : null}
    </ThemeContext.Provider>
  )
}
