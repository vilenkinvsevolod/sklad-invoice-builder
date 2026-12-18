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

/** Product rule: dates are always dd.mm.yyyy. "2025-12-06" → "06.12.2025". */
export function formatDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  if (!y || !m || !d) return iso
  return `${d}.${m}.${y}`
}

/** "2025-12-06" + 10 days → "2025-12-16" (calendar days, no time zone shifts). */
export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T00:00:00Z`)
  date.setUTCDate(date.getUTCDate() + days)
  return date.toISOString().slice(0, 10)
}

export function formatQuantity(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(3).replace(/0+$/, '')
}
