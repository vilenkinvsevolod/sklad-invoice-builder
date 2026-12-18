import { describe, expect, it } from 'vitest'
import { formatDate, formatMoney, formatPercent } from './format'

describe('format', () => {
  it('groups thousands with a no-break space and keeps two decimals', () => {
    expect(formatMoney(1160)).toBe('1\u00a0160.00')
    expect(formatMoney(1234567.5)).toBe('1\u00a0234\u00a0567.50')
    expect(formatMoney(-15)).toBe('−15.00')
  })

  it('prints dates as dd.mm.yyyy', () => {
    expect(formatDate('2025-12-06')).toBe('06.12.2025')
  })

  it('prints percents without trailing zeros', () => {
    expect(formatPercent(21)).toBe('21%')
    expect(formatPercent(5.5)).toBe('5.5%')
  })
})
