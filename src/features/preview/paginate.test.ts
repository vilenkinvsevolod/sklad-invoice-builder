import { describe, expect, it } from 'vitest'
import { paginate, type Measurements } from './paginate'

const base = (rows: number[], extra: Partial<Measurements['parts']> = {}): Measurements => ({
  parts: { header: 100, meta: 100, title: 50, totals: 150, note: 40, payment: 100, ...extra },
  tableGap: 16,
  thead: 34,
  rows,
})

describe('paginate', () => {
  it('fits a short invoice on one page', () => {
    const pages = paginate(base([40, 40, 40, 40]), 1000)
    expect(pages).toHaveLength(1)
    expect(pages[0]).toEqual([
      { type: 'part', key: 'header' },
      { type: 'part', key: 'meta' },
      { type: 'part', key: 'title' },
      { type: 'rows', from: 0, to: 4, gap: true },
      { type: 'part', key: 'totals' },
      { type: 'part', key: 'note' },
      { type: 'part', key: 'payment' },
    ])
  })

  it('repeats the table on the next page and never splits a row', () => {
    // Page 1: 250 of parts + 16 + 34 = 300, room for 17 rows of 40 (980).
    const pages = paginate(base(Array(30).fill(40)), 1000)
    expect(pages[0]?.at(-1)).toEqual({ type: 'rows', from: 0, to: 17, gap: true })
    expect(pages[1]?.[0]).toEqual({ type: 'rows', from: 17, to: 30, gap: false })
  })

  it('moves totals to the next page as a whole', () => {
    const pages = paginate(base(Array(17).fill(40)), 1000)
    expect(pages).toHaveLength(2)
    expect(pages[1]?.[0]).toEqual({ type: 'part', key: 'totals' })
  })

  it('keeps the heading with the first row', () => {
    const pages = paginate(base([40], { meta: 860 }), 1000)
    expect(pages[0]?.map((i) => (i.type === 'part' ? i.key : 'rows'))).toEqual(['header', 'meta'])
    expect(pages[1]?.[0]).toEqual({ type: 'part', key: 'title' })
  })

  it('skips parts that are not printed', () => {
    const pages = paginate(base([40], { note: 0, payment: 0 }), 1000)
    expect(pages[0]?.some((i) => i.type === 'part' && (i.key === 'note' || i.key === 'payment'))).toBe(false)
  })
})
