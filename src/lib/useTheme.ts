import { useCallback, useState } from 'react'

export type Theme = 'light' | 'dark'

const KEY = 'sklad.theme'

/** Light or dark theme of the product shell. The first paint is set by the script in index.html. */
export function useTheme() {
  const [theme, setTheme] = useState<Theme>(() =>
    document.documentElement.classList.contains('dark') ? 'dark' : 'light',
  )

  const toggle = useCallback(() => {
    setTheme((current) => {
      const next: Theme = current === 'dark' ? 'light' : 'dark'
      document.documentElement.classList.toggle('dark', next === 'dark')
      try {
        localStorage.setItem(KEY, next)
      } catch {
        // Storage disabled: the choice lasts until reload.
      }
      return next
    })
  }, [])

  return { theme, toggle }
}
