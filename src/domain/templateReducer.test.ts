import { describe, expect, it } from 'vitest'
import { createDefaultTemplate, createFullTemplate } from './template'
import { templateReducer } from './templateReducer'

const visibleKeys = (t: ReturnType<typeof createDefaultTemplate>) => t.columns.filter((c) => c.visible).map((c) => c.key)

describe('templateReducer', () => {
  it('renames a column', () => {
    const t = templateReducer(createDefaultTemplate(), { type: 'renameColumn', key: 'title', label: 'Lot description' })
    expect(t.columns.find((c) => c.key === 'title')?.label).toBe('Lot description')
  })

  it('adds the VAT amount column in its natural place, before the total', () => {
    const t = templateReducer(createDefaultTemplate(), { type: 'toggleColumn', key: 'vatAmount', visible: true })
    expect(visibleKeys(t).slice(-3)).toEqual(['vatRate', 'vatAmount', 'amount'])
  })

  it('keeps a user-defined order when adding a column', () => {
    let t = templateReducer(createDefaultTemplate(), { type: 'moveColumn', key: 'amount', toIndex: 0 })
    t = templateReducer(t, { type: 'toggleColumn', key: 'vatAmount', visible: true })
    expect(visibleKeys(t)[0]).toBe('amount')
    expect(visibleKeys(t).at(-1)).toBe('vatAmount')
  })

  it('adds a column first when it has no natural neighbour on the left', () => {
    let t = templateReducer(createDefaultTemplate(), { type: 'toggleColumn', key: 'index', visible: false })
    t = templateReducer(t, { type: 'toggleColumn', key: 'index', visible: true })
    expect(visibleKeys(t)[0]).toBe('index')
  })

  it('hides VAT columns', () => {
    const t = templateReducer(createDefaultTemplate(), { type: 'toggleColumn', key: 'vatRate', visible: false })
    expect(visibleKeys(t)).not.toContain('vatRate')
  })

  it('keeps at least one visible column', () => {
    let t = createDefaultTemplate()
    for (const key of visibleKeys(t)) t = templateReducer(t, { type: 'toggleColumn', key, visible: false })
    expect(visibleKeys(t)).toHaveLength(1)
  })

  it('reorders columns', () => {
    const t = templateReducer(createDefaultTemplate(), { type: 'moveColumn', key: 'amount', toIndex: 0 })
    expect(t.columns[0]?.key).toBe('amount')
  })

  it('never hides the grand total', () => {
    const t = templateReducer(createDefaultTemplate(), { type: 'toggleTotal', key: 'grandTotal', visible: false })
    expect(t.totals.find((x) => x.key === 'grandTotal')?.visible).toBe(true)
  })

  it('hides any other total', () => {
    let t = createDefaultTemplate()
    for (const key of ['subtotal', 'vat', 'shipping', 'insurance'] as const) {
      t = templateReducer(t, { type: 'toggleTotal', key, visible: false })
    }
    expect(t.totals.filter((x) => x.visible).map((x) => x.key)).toEqual(['grandTotal'])
  })

  it('switches blocks on and off', () => {
    let t = createDefaultTemplate()
    for (const block of ['logo', 'contacts', 'counterparty', 'payment'] as const) {
      t = templateReducer(t, { type: 'toggleBlock', block, visible: false })
      expect(t[block].visible).toBe(false)
    }
    t = templateReducer(t, { type: 'toggleBlock', block: 'warehouse', visible: true })
    expect(t.warehouse.visible).toBe(true)
  })

  it('switches full product names and VAT display', () => {
    let t = templateReducer(createDefaultTemplate(), { type: 'setFullProductNames', value: true })
    t = templateReducer(t, { type: 'setVatDisplay', value: 'code' })
    expect(t).toMatchObject({ fullProductNames: true, vatDisplay: 'code' })
  })

  it('full template has every field switched on', () => {
    const t = createFullTemplate()
    expect(t.columns.every((c) => c.visible)).toBe(true)
    expect(t.totals.every((x) => x.visible)).toBe(true)
    expect(Object.values(t.contacts.fields).every(Boolean)).toBe(true)
    expect(Object.values(t.counterparty.fields).every(Boolean)).toBe(true)
    expect(Object.values(t.payment.fields).every((f) => f.visible)).toBe(true)
    expect(t).toMatchObject({ fullProductNames: true, vatDisplay: 'code', warehouse: { visible: true, showAddress: true } })
  })

  it('keeps the validity term within 0–365 whole days', () => {
    const t = createDefaultTemplate()
    expect(templateReducer(t, { type: 'setValidityDays', days: 14.6 }).validity.days).toBe(15)
    expect(templateReducer(t, { type: 'setValidityDays', days: 999 }).validity.days).toBe(365)
    expect(templateReducer(t, { type: 'setValidityDays', days: Number.NaN }).validity.days).toBe(0)
  })
})
