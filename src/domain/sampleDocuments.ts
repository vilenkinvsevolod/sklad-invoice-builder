import type { Invoice, Party } from './invoice'
import { SAMPLE_INVOICES } from './sampleInvoices'

/** Sales invoices for the documents list of the print scenario. */

export type DocumentStatus = 'Draft' | 'Reserved' | 'Shipped' | 'Done'
export type PaymentStatus = 'Not paid' | 'Partially paid' | 'Paid'

export interface SalesDocument {
  id: string
  invoice: Invoice
  status: DocumentStatus
  payment: PaymentStatus
  responsible: string
}

const short = SAMPLE_INVOICES.short.invoice
const long = SAMPLE_INVOICES.long.invoice

const party = (name: string, address: string, taxId: string): Party => ({
  name,
  address,
  taxId,
  email: `billing@${name.toLowerCase().replace(/[^a-z]+/g, '')}.com`,
  phone: '+34 600 000 000',
})

const doc = (
  number: string,
  date: string,
  customer: Party,
  lines: Invoice['lines'],
  status: DocumentStatus,
  payment: PaymentStatus,
): SalesDocument => {
  const due = new Date(`${date}T00:00:00Z`)
  due.setUTCDate(due.getUTCDate() + 10)
  return {
    id: number,
    invoice: { ...short, number, date, dueDate: due.toISOString().slice(0, 10), customer, lines },
    status,
    payment,
    responsible: 'Ivanov V. V.',
  }
}

export const SAMPLE_DOCUMENTS: SalesDocument[] = [
  doc('SEL-00128', '2025-12-06', short.customer, short.lines, 'Done', 'Paid'),
  doc('SEL-00127', '2025-12-05', party('John Collector', 'Carrer de Mallorca, 214, 08008 Barcelona, Spain', 'ES12345678Z'), long.lines.slice(0, 2), 'Shipped', 'Partially paid'),
  doc('SEL-00126', '2025-12-04', party('Numis Supply GmbH', 'Kaiserstraße 12, 60311 Frankfurt am Main, Germany', 'DE811234567'), long.lines.slice(2, 14), 'Reserved', 'Not paid'),
  doc('SEL-00125', '2025-12-02', party('Aurum Auctions Ltd', '14 Bury Street, London SW1Y 6AL, United Kingdom', 'GB123456789'), long.lines, 'Done', 'Paid'),
  doc('SEL-00124', '2025-11-28', party('Heritage Coins S.L.', 'Calle de Serrano, 45, 28001 Madrid, Spain', 'ESB87654321'), long.lines.slice(5, 9), 'Draft', 'Not paid'),
  doc('SEL-00123', '2025-11-27', party('Maya Thornton', '221 Rue de Rivoli, 75001 Paris, France', 'FR40303265045'), long.lines.slice(10, 11), 'Done', 'Paid'),
]
