import type { CurrencyCode } from './invoice'

const CURRENCY_SYMBOL: Record<CurrencyCode, string> = { EUR: '€', USD: '$', GBP: '£' }

export const currencySymbol = (code: CurrencyCode): string => CURRENCY_SYMBOL[code]

/**
 * "1160.5" → "1 160.50". Thousands are separated by a no-break space so a
 * number never wraps inside a narrow table cell.
 */
export function formatMoney(value: number): string {
  const sign = value < 0 ? '−' : ''
  const [int = '0', frac = '00'] = Math.abs(value).toFixed(2).split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')
  return `${sign}${grouped}.${frac}`
}

/** "21" → "21%", "5.5" → "5.5%". */
export function formatPercent(value: number): string {
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`
}

/**
 * Product rule for dates:
 * - a date alone is dd.mm.yyyy — "2025-12-06" → "06.12.2025" (formatDate);
 * - a date with a time, and a date in an input field, is dd.mm.yy — "06.12.25 22:30:55" (formatShortDate).
 */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}.${m}.${y}`
}

/** "2025-12-06" → "06.12.25": next to a time and in date inputs. */
export function formatShortDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}.${m}.${y.slice(-2)}`
}

/** "2025-12-06" + 10 days → "2025-12-16" (calendar days, no time zone shifts). */
export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

/** Whole calendar days from one ISO date to another; negative when `to` is earlier. */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000)
}

/** Today in the viewer's time zone, yyyy-mm-dd. */
export function todayIso(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

/**
 * Typed date → ISO: “20.12.26” or “20.12.2026” (also with / or -, one-digit day and month) → “2026-12-20”.
 * A two-digit year means 20yy. Null when the text is not a real calendar date, e.g. 31.02.26.
 */
export function parseDate(text: string): string | null {
  const match = text.trim().match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2}|\d{4})$/)
  if (!match) return null
  const [, d = '', m = '', yy = ''] = match
  const y = yy.length === 2 ? `20${yy}` : yy
  const iso = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  const date = new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === iso ? iso : null
}

export function formatQuantity(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/0+$/, '')
}
