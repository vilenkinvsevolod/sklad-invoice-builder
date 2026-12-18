/**
 * Invoice document data — what the system hands to the print form.
 * The template (see template.ts) decides which parts of it are shown and how they are labelled.
 */

export type CurrencyCode = 'EUR' | 'USD' | 'GBP'

export interface Party {
  name: string
  /** Full postal address in one line. */
  address: string
  taxId?: string
  regNumber?: string
  email?: string
  phone?: string
  website?: string
  /** Organization logo from the organization settings (URL or data URL). */
  logo?: string
}

export interface BankDetails {
  bankName: string
  bankAddress: string
  recipient: string
  iban: string
  swift: string
}

export interface Warehouse {
  name: string
  address: string
}

export interface InvoiceLine {
  id: string
  systemId: string
  article: string
  lotNumber: string
  auctionNumber: string
  title: string
  quantity: number
  unit: string
  /** Unit price in major currency units. Includes VAT when `pricesIncludeVat` is true. */
  price: number
  /** 0–100. */
  discountPercent: number
  /** 0–100. */
  vatRate: number
}

export interface Invoice {
  number: string
  /** ISO date, yyyy-mm-dd. */
  date: string
  /** ISO date, yyyy-mm-dd. */
  dueDate: string
  currency: CurrencyCode
  pricesIncludeVat: boolean
  seller: Party
  customer: Party
  warehouse: Warehouse
  bank: BankDetails
  lines: InvoiceLine[]
  /**
   * Codes of VAT rates from the organization's VAT reference, by rate,
   * e.g. Austria marks rates with letters: { 20: 'A', 10: 'B', 13: 'C', 0: 'D' }.
   */
  vatCodes: Record<number, string>
  shipping: number
  insurance: number
  /** VAT rate of the services (shipping, insurance); their prices follow `pricesIncludeVat`. */
  servicesVatRate: number
}
