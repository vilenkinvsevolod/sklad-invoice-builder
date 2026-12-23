import { useEffect, useState } from 'react'

export type SortDir = 'asc' | 'desc'

export interface SortState {
  key: string
  dir: SortDir
}

/** What the "Columns" panel saves: order, hidden and pinned columns, and the default sorting. */
export interface ColumnPrefs {
  order: string[]
  hidden: string[]
  pinned: string[]
  sort: SortState
}

/**
 * State kept between visits, per browser, like the live product keeps it per user.
 * Storage may be unavailable or hold an older shape, so reads fall back to the default.
 */
export function useStoredState<T>(key: string, fallback: T, isValid: (value: unknown) => value is T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      const parsed: unknown = raw ? JSON.parse(raw) : undefined
      return isValid(parsed) ? parsed : fallback
    } catch {
      return fallback
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage is a convenience: without it the settings just last until reload.
    }
  }, [key, value])
  return [value, setValue] as const
}

/** Saved prefs are used only if they still describe the same set of columns. */
export function isColumnPrefs(keys: string[]) {
  return (value: unknown): value is ColumnPrefs => {
    if (!value || typeof value !== 'object') return false
    const v = value as Partial<ColumnPrefs>
    return (
      Array.isArray(v.order) &&
      v.order.length === keys.length &&
      keys.every((k) => v.order!.includes(k)) &&
      Array.isArray(v.hidden) &&
      Array.isArray(v.pinned) &&
      typeof v.sort?.key === 'string' &&
      keys.includes(v.sort.key) &&
      (v.sort.dir === 'asc' || v.sort.dir === 'desc')
    )
  }
}

export function isWidths(value: unknown): value is Record<string, number> {
  return !!value && typeof value === 'object' && Object.values(value).every((w) => typeof w === 'number' && w > 0)
}
