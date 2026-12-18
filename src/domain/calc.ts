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
  shipping: number
  insurance: number
  /** VAT on services (shipping and insurance) at `servicesVatRate`. */
  servicesVat: number
  grandTotal: number
}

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
  const extrasCents = toCents(invoice.shipping) + toCents(invoice.insurance)
  const rate = invoice.servicesVatRate / 100
  const servicesVatCents = invoice.pricesIncludeVat
    ? extrasCents - Math.round(extrasCents / (1 + rate))
    : Math.round(extrasCents * rate)
  const grandCents =
    amountCents + extrasCents + (invoice.pricesIncludeVat ? 0 : vatCents + servicesVatCents)

  return {
    subtotal: fromCents(grossCents),
    discount: fromCents(discountCents),
    vat,
    vatTotal: fromCents(vatCents),
    shipping: invoice.shipping,
    insurance: invoice.insurance,
    servicesVat: fromCents(servicesVatCents),
    grandTotal: fromCents(grandCents),
  }
}
