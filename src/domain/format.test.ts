import { describe, expect, it } from 'vitest'
import { addDays, daysBetween, formatDate, formatMoney, formatPercent, formatShortDate, parseDate, todayIso } from './format'

describe('format', () => {
  it('groups thousands with a no-break space and keeps two decimals', () => {
    expect(formatMoney(1160)).toBe('1\u00a0160.00')
    expect(formatMoney(1234567.5)).toBe('1\u00a0234\u00a0567.50')
    expect(formatMoney(-15)).toBe('−15.00')
  })

  it('prints dates as dd.mm.yyyy', () => {
    expect(formatDate('2025-12-06')).toBe('06.12.2025')
    expect(formatShortDate('2025-12-06')).toBe('06.12.25')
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

describe('daysBetween', () => {
  it('counts calendar days both ways', () => {
    expect(daysBetween('2026-12-18', '2026-12-20')).toBe(2)
    expect(daysBetween('2026-12-18', '2027-01-01')).toBe(14)
    expect(daysBetween('2026-12-20', '2026-12-18')).toBe(-2)
  })
})

describe('parseDate', () => {
  it('reads dd.mm.yyyy and its variants', () => {
    expect(parseDate('20.12.2026')).toBe('2026-12-20')
    expect(parseDate('20.12.26')).toBe('2026-12-20')
    expect(parseDate(' 2/1/2027 ')).toBe('2027-01-02')
    expect(parseDate('05-03-2027')).toBe('2027-03-05')
  })

  it('rejects text that is not a real date', () => {
    expect(parseDate('31.02.2026')).toBeNull()
    expect(parseDate('2026-12-20')).toBeNull()
    expect(parseDate('')).toBeNull()
  })
})

describe('todayIso', () => {
  it('uses the local calendar date', () => {
    expect(todayIso(new Date(2026, 11, 18, 23, 59))).toBe('2026-12-18')
  })
})
