import type { Invoice, InvoiceLine } from './invoice'

/**
 * All money maths runs in integer cents so that sums never drift
 * (0.1 + 0.2 problems) and every figure on the form adds up to the total.
 */
const toCents = (value: number): number => Math.round(value * 100)
const fromCents = (cents: number): number => cents / 100

export interface LineAmounts {
  /** Price × quantity before discount. */
  gross: number
  discount: number
  /** Line amount after discount — what the "Amount" column shows. */
  amount: number
  vatAmount: number
}

export function calcLine(line: InvoiceLine, pricesIncludeVat: boolean): LineAmounts {
  const grossCents = toCents(line.price * line.quantity)
  const discountCents = Math.round((grossCents * line.discountPercent) / 100)
  const amountCents = grossCents - discountCents
  const vatCents = pricesIncludeVat
    ? amountCents - Math.round(amountCents / (1 + line.vatRate / 100))
    : Math.round((amountCents * line.vatRate) / 100)

  return {
    gross: fromCents(grossCents),
    discount: fromCents(discountCents),
    amount: fromCents(amountCents),
    vatAmount: fromCents(vatCents),
  }
}

export interface VatBucket {
  rate: number
  amount: number
}

export interface InvoiceTotals {
  /** Sum of line amounts before discount. */
  subtotal: number
  discount: number
  /** VAT per rate, ascending by rate. Only rates that appear on the invoice. */
  vat: VatBucket[]
  vatTotal: number
  /** Sum of the document's services, as the backend gave them. */
  services: number
  /** VAT of the document's services, as the backend gave it. */
  servicesVat: number
  grandTotal: number
}

/**
 * Stand-in for the totals the backend returns with the document: the prototype has no backend,
 * so goods are summed here. Services are only added up, never recalculated.
 */
export function calcTotals(invoice: Invoice): InvoiceTotals {
  let grossCents = 0
  let discountCents = 0
  let amountCents = 0
  const vatByRate = new Map<number, number>()

  for (const line of invoice.lines) {
    const amounts = calcLine(line, invoice.pricesIncludeVat)
    grossCents += toCents(amounts.gross)
    discountCents += toCents(amounts.discount)
    amountCents += toCents(amounts.amount)
    vatByRate.set(line.vatRate, (vatByRate.get(line.vatRate) ?? 0) + toCents(amounts.vatAmount))
  }

  const vat = [...vatByRate.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rate, cents]) => ({ rate, amount: fromCents(cents) }))
  const vatCents = [...vatByRate.values()].reduce((sum, cents) => sum + cents, 0)
  // Services are not recalculated: their amounts and VAT are taken from the document.
  const servicesCents = invoice.services.reduce((sum, s) => sum + toCents(s.amount), 0)
  const servicesVatCents = invoice.services.reduce((sum, s) => sum + toCents(s.vatAmount), 0)
  const grandCents =
    amountCents + servicesCents + (invoice.pricesIncludeVat ? 0 : vatCents + servicesVatCents)

  return {
    subtotal: fromCents(grossCents),
    discount: fromCents(discountCents),
    vat,
    vatTotal: fromCents(vatCents),
    services: fromCents(servicesCents),
    servicesVat: fromCents(servicesVatCents),
    grandTotal: fromCents(grandCents),
  }
}
