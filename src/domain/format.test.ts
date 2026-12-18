import { describe, expect, it } from 'vitest'
import { addDays, formatDate, formatMoney, formatPercent } from './format'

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

describe('addDays', () => {
  it('adds calendar days across month and year ends', () => {
    expect(addDays('2025-12-06', 10)).toBe('2025-12-16')
    expect(addDays('2025-12-28', 10)).toBe('2026-01-07')
    expect(addDays('2024-02-28', 1)).toBe('2024-02-29')
  })
})
