/** Unbreakable parts of the invoice, in print order (the items table is split separately). */
export type PartKey = 'header' | 'meta' | 'title' | 'totals' | 'note' | 'payment'

export type PageItem =
  | { type: 'part'; key: PartKey }
  /** Rows [from, to) of the items table with the header repeated; `gap` adds space above it. */
  | { type: 'rows'; from: number; to: number; gap: boolean }

export type Page = PageItem[]

export interface Measurements {
  /** Heights including their own top spacing; 0 for parts that are not printed. */
  parts: Record<PartKey, number>
  /** Space between the heading and the table. */
  tableGap: number
  thead: number
  rows: number[]
}

/**
 * Lays the measured invoice out on pages of `pageHeight` px.
 * - The heading stays with the table header and the first row.
 * - The table header repeats on every page; rows never split.
 * - Totals, note and payment details move to the next page as a whole.
 */
export function paginate(m: Measurements, pageHeight: number): Page[] {
  const pages: Page[] = [[]]
  let used = 0

  const current = () => pages[pages.length - 1]!
  const newPage = () => {
    pages.push([])
    used = 0
  }
  const place = (key: PartKey) => {
    const h = m.parts[key]
    if (h === 0) return
    if (used > 0 && used + h > pageHeight) newPage()
    current().push({ type: 'part', key })
    used += h
  }

  place('header')
  place('meta')

  // Heading + table header + first row never get separated.
  const firstRow = m.rows[0] ?? 0
  if (used > 0 && used + m.parts.title + m.tableGap + m.thead + firstRow > pageHeight) newPage()
  current().push({ type: 'part', key: 'title' })
  used += m.parts.title

  let segment: Extract<PageItem, { type: 'rows' }> | null = null
  m.rows.forEach((rowHeight, i) => {
    if (segment && used + rowHeight <= pageHeight) {
      segment.to = i + 1
      used += rowHeight
      return
    }
    // Start a table segment: continue on this page only at the very start of the table.
    if (segment) newPage()
    const gap = used > 0
    const head = (gap ? m.tableGap : 0) + m.thead
    segment = { type: 'rows', from: i, to: i + 1, gap }
    current().push(segment)
    used += head + rowHeight
  })

  place('totals')
  place('note')
  place('payment')

  return pages
}
