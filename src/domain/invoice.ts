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

/**
 * A row of the document's "Services" table (References → Services: delivery, expertise…).
 * Amount and VAT come from the backend as they are; the print form never recalculates them.
 */
export interface InvoiceService {
  id: string
  /** System ID from References → Services, e.g. SRV-00004. */
  systemId: string
  article: string
  name: string
  quantity: number
  /** Unit price, as the backend gave it. */
  price: number
  /** Amount of the service in the document, includes VAT when `pricesIncludeVat` is true. */
  amount: number
  /** 0–100. */
  vatRate: number
  vatAmount: number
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
   * Synonyms of VAT rates from References → VAT, by rate, e.g. { 20: 'A', 10: 'B', 0: 'D' }.
   * The synonym is optional: a rate without one is printed as a percentage.
   */
  vatCodes: Record<number, string>
  /** Services of the document, in the document's order. */
  services: InvoiceService[]
}
