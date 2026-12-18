/**
 * Text measuring for length limits "up to the right edge": a field accepts only as
 * many characters as fit its own width, or the width the text gets on the printed sheet.
 */

let context: CanvasRenderingContext2D | null | undefined

function getContext(): CanvasRenderingContext2D | null {
  if (context === undefined) {
    context = typeof document === 'undefined' ? null : document.createElement('canvas').getContext('2d')
  }
  return context
}

export function measureText(text: string, font: string): number {
  const ctx = getContext()
  if (!ctx) return 0
  ctx.font = font
  return ctx.measureText(text).width
}

export interface WidthLimit {
  /** CSS font shorthand the text is rendered with, e.g. "400 13px Roboto". */
  font: string
  /** Available width in px. */
  width: number
  /** Text printed right after the value, e.g. ":" or ", EUR". */
  suffix?: string
  /** The text is printed in capitals. */
  uppercase?: boolean
}

/** Longest prefix of `text` that fits the limit. */
export function fitText(text: string, limit: WidthLimit): string {
  if (limit.width <= 0) return text
  const width = (s: string) => {
    const shown = `${s}${limit.suffix ?? ''}`
    return measureText(limit.uppercase ? shown.toUpperCase() : shown, limit.font)
  }
  if (width(text) <= limit.width) return text
  let lo = 0
  let hi = text.length
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2)
    if (width(text.slice(0, mid)) <= limit.width) lo = mid
    else hi = mid - 1
  }
  return text.slice(0, lo)
}
