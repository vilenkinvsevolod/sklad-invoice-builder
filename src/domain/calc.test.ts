import { describe, expect, it } from 'vitest'
import { calcLine, calcTotals } from './calc'
import { SAMPLE_INVOICES } from './sampleInvoices'
import type { Invoice, InvoiceLine } from './invoice'

const line = (overrides: Partial<InvoiceLine>): InvoiceLine => ({
  id: 'l',
  systemId: '1',
  article: 'a',
  lotNumber: '1',
  auctionNumber: '1',
  title: 't',
  quantity: 1,
  unit: 'pcs',
  price: 100,
  discountPercent: 0,
  vatRate: 0,
  ...overrides,
})

describe('calcLine', () => {
  it('extracts VAT from a VAT-inclusive price', () => {
    // Figma print form: 40.00 incl. 21% VAT → 6.94 VAT
    expect(calcLine(line({ price: 40, vatRate: 21 }), true).vatAmount).toBe(6.94)
  })

  it('adds VAT on top of a net price', () => {
    expect(calcLine(line({ price: 40, vatRate: 21 }), false).vatAmount).toBe(8.4)
  })

  it('applies the discount before VAT', () => {
    const r = calcLine(line({ price: 75, quantity: 2, discountPercent: 10, vatRate: 21 }), false)
    expect(r).toEqual({ gross: 150, discount: 15, amount: 135, vatAmount: 28.35 })
  })
})

describe('calcTotals', () => {
  it('matches the Figma print form figures', () => {
    const t = calcTotals(SAMPLE_INVOICES.short.invoice)
    expect(t.subtotal).toBe(1160)
    expect(t.vat).toEqual([
      { rate: 0, amount: 0 },
      { rate: 21, amount: 6.94 },
    ])
    expect(t.grandTotal).toBe(1195)
  })

  it('adds VAT to the grand total for net prices', () => {
    const invoice: Invoice = {
      ...SAMPLE_INVOICES.short.invoice,
      pricesIncludeVat: false,
      services: [],
      lines: [line({ price: 100, vatRate: 21 })],
    }
    expect(calcTotals(invoice).grandTotal).toBe(121)
  })

  it('never drifts on fractional cents', () => {
    const invoice: Invoice = {
      ...SAMPLE_INVOICES.short.invoice,
      services: [],
      lines: Array.from({ length: 10 }, (_, i) => line({ id: String(i), price: 0.1 })),
    }
    expect(calcTotals(invoice).grandTotal).toBe(1)
  })
})

describe('services', () => {
  const base = SAMPLE_INVOICES.short.invoice

  it('takes service amounts and VAT from the document without recalculating', () => {
    // Delivery 25 (VAT 4.34) + insurance 10 (VAT 1.74), prices include VAT: the total does not change
    const totals = calcTotals(base)
    expect(totals.services).toBe(35)
    expect(totals.servicesVat).toBe(6.08)
    expect(totals.grandTotal).toBe(1195)
  })

  it('adds service VAT on top of net prices', () => {
    const services = [{ id: 's', systemId: 'SRV-1', article: '', name: 'Delivery', quantity: 1, price: 35, amount: 35, vatRate: 20, vatAmount: 7 }]
    const totals = calcTotals({ ...base, pricesIncludeVat: false, lines: [], services })
    expect(totals.servicesVat).toBe(7)
    expect(totals.grandTotal).toBe(42)
  })
})
