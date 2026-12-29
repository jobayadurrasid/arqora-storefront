import { useState, useRef, useEffect } from 'react'
import type { ThemeId } from '@/config/themes'
import { useTheme } from '@/stores/themeContextDef'

/** Sets the theme for the whole store. Render it only inside the admin console. */
export function ThemeSwitcher() {
  const { theme, themes, setTheme } = useTheme()
  const [isOpen, setIsOpen] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState('')
  const containerRef = useRef<HTMLDivElement>(null)

  const activeTheme = themes.find((t) => t.id === theme) || themes[0]

  const handleSelect = async (next: ThemeId) => {
    setIsSaving(true)
    setError('')
    try {
      await setTheme(next)
      setIsOpen(false)
    } catch {
      setError('Could not save the theme. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  useEffect(() => {
    if (!isOpen) return

    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleMouseDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handleMouseDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setError('')
          setIsOpen((prev) => !prev)
        }}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Store theme: ${activeTheme.label}`}
        className="border border-secondary/20 bg-surface text-secondary hover:border-secondary rounded-lg px-2.5 py-1.5 text-xs font-medium flex items-center gap-2 cursor-pointer transition"
      >
        <span className="flex items-center -space-x-1" aria-hidden="true">
          <span
            className="w-3 h-3 rounded-full border border-secondary/25"
            style={{ backgroundColor: activeTheme.preview.primary }}
          />
          <span
            className="w-3 h-3 rounded-full border border-secondary/25"
            style={{ backgroundColor: activeTheme.preview.secondary }}
          />
          <span
            className="w-3 h-3 rounded-full border border-secondary/25"
            style={{ backgroundColor: activeTheme.preview.action }}
          />
        </span>
        <span className="hidden sm:inline">{activeTheme.label}</span>
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-56 rounded-xl border border-secondary/15 bg-surface shadow-lg p-1.5 z-50">
          <p className="px-2.5 py-1.5 text-xs font-normal text-secondary/65">
            Applies to all visitors
          </p>
          <div role="listbox" aria-label="Select store theme">
            {themes.map((item) => {
              const isSelected = item.id === theme
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={isSaving}
                  onClick={() => handleSelect(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-left transition cursor-pointer disabled:cursor-wait disabled:opacity-60 ${
                    isSelected
                      ? 'bg-muted text-secondary'
                      : 'text-secondary hover:bg-muted/70'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="flex items-center -space-x-1 shrink-0" aria-hidden="true">
                      <span
                        className="w-3 h-3 rounded-full border border-secondary/25"
                        style={{ backgroundColor: item.preview.primary }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-secondary/25"
                        style={{ backgroundColor: item.preview.secondary }}
                      />
                      <span
                        className="w-3 h-3 rounded-full border border-secondary/25"
                        style={{ backgroundColor: item.preview.action }}
                      />
                    </span>
                    <div className="min-w-0">
                      <span className="block text-xs font-semibold text-secondary truncate">
                        {item.label}
                      </span>
                      <span className="block text-xs text-secondary/65 truncate">
                        {item.description}
                      </span>
                    </div>
                  </div>
                  {isSelected && (
                    <span className="text-xs font-semibold text-action shrink-0" aria-hidden="true">
                      ✓
                    </span>
                  )}
                </button>
              )
            })}
          </div>
          {error && (
            <p role="alert" className="px-2.5 py-1.5 text-xs font-medium text-danger">
              {error}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
