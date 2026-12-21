import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultTemplate } from '@/domain/template'
import { loadState } from './storage'

const KEY = 'sklad.invoice-templates'

describe('storage', () => {
  beforeEach(() => localStorage.clear())

  it('seeds the standard, compact and full templates', () => {
    const names = loadState().templates.map((t) => t.name)
    expect(names).toEqual(['Standard invoice', 'Compact, no bank details', 'Full of fields invoice'])
  })

  it('upgrades v1 templates and adds the full template once', () => {
    const { fullProductNames: _f, vatDisplay: _v, ...v1 } = createDefaultTemplate({ name: 'Mine' })
    localStorage.setItem(KEY, JSON.stringify({ templates: [{ ...v1, version: 1 }] }))

    const first = loadState().templates
    expect(first.map((t) => t.name)).toEqual(['Mine', 'Full of fields invoice'])
    expect(first[0]).toMatchObject({ version: 5, fullProductNames: false, vatDisplay: 'rate' })

    localStorage.setItem(KEY, JSON.stringify({ templates: first }))
    expect(loadState().templates).toHaveLength(2)
  })

  it('upgrades v2 templates: no uploaded logo, no Unit column, new rows added hidden', () => {
    const t = createDefaultTemplate({ name: 'Old' })
    const v2 = {
      ...t,
      version: 2,
      logo: { visible: false, src: 'data:image/png;base64,AAA' },
      columns: [...t.columns, { key: 'unit', label: 'Unit', visible: true }],
      totals: t.totals.filter((x) => x.key !== 'servicesVat'),
    }
    localStorage.setItem(KEY, JSON.stringify({ templates: [v2] }))

    const [migrated] = loadState().templates
    expect(migrated?.logo).toEqual({ visible: false })
    expect(migrated?.columns.map((c) => c.key)).not.toContain('unit')
    expect(migrated?.totals.map((x) => x.key).slice(-2)).toEqual(['servicesVat', 'grandTotal'])
    expect(migrated?.totals.find((x) => x.key === 'servicesVat')?.visible).toBe(false)
    expect(migrated?.validity).toEqual({ visible: true, label: 'Valid until', days: 10 })
  })

  it('turns the fixed shipping and insurance rows of v4 into one services row', () => {
    const t = createDefaultTemplate({ name: 'v4' })
    const totals = [
      { key: 'subtotal', label: 'Subtotal', visible: true },
      { key: 'vat', label: 'VAT', visible: true },
      { key: 'shipping', label: 'Delivery', visible: false },
      { key: 'insurance', label: 'Insurance', visible: true },
      { key: 'servicesVat', label: 'VAT on services', visible: false },
      { key: 'grandTotal', label: 'Total', visible: true },
    ]
    localStorage.setItem(KEY, JSON.stringify({ templates: [{ ...t, version: 4, totals, servicesDisplay: undefined }] }))

    const [migrated] = loadState().templates
    // The services row takes the place of the old rows; "Discount", missing in this data, is added hidden before the total.
    expect(migrated?.totals.map((x) => x.key)).toEqual(['subtotal', 'vat', 'services', 'servicesVat', 'discount', 'grandTotal'])
    expect(migrated?.totals.find((x) => x.key === 'services')).toEqual({ key: 'services', label: 'Services', visible: true })
    expect(migrated?.servicesDisplay).toBe('itemized')
  })

  it('moves hidden columns of v3 templates from the end to their natural place', () => {
    const t = createDefaultTemplate({ name: 'v3' })
    const visible = t.columns.filter((c) => c.visible)
    const hidden = t.columns.filter((c) => !c.visible)
    // v3 kept the user's order of visible columns and appended hidden ones.
    const reordered = [visible[7]!, ...visible.slice(0, 7), ...hidden]
    localStorage.setItem(KEY, JSON.stringify({ templates: [{ ...t, version: 3, columns: reordered }] }))

    const [migrated] = loadState().templates
    expect(migrated?.columns.map((c) => c.key)).toEqual([
      'amount', 'index', 'systemId', 'article', 'lotNumber', 'auctionNumber', 'title',
      'quantity', 'price', 'discount', 'vatRate', 'vatAmount',
    ])
    expect(migrated?.columns.filter((c) => c.visible)).toEqual(reordered.filter((c) => c.visible))
  })
})
