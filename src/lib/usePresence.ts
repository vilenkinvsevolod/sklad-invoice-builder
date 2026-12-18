import { useEffect, useState } from 'react'

export type PresenceState = 'open' | 'closed'

/**
 * Keeps an element mounted while it animates out. The element gets data-state and
 * animates in through CSS @starting-style, out through the "closed" state.
 */
export function usePresence(open: boolean, exitMs = 150): { mounted: boolean; state: PresenceState } {
  const [lingering, setLingering] = useState(open)

  useEffect(() => {
    if (open) {
      setLingering(true)
      return
    }
    const t = window.setTimeout(() => setLingering(false), exitMs)
    return () => window.clearTimeout(t)
  }, [open, exitMs])

  return { mounted: open || lingering, state: open ? 'open' : 'closed' }
}
