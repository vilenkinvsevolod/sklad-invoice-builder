import type { Invoice, Party } from './invoice'
import { SAMPLE_INVOICES } from './sampleInvoices'

/** Sales invoices for the documents list of the print scenario (fields as in the live product's list). */

export type DocumentStatus = 'Draft' | 'Reserved' | 'Shipped' | 'Done'
export type PaymentStatus = 'Not paid' | 'Partially paid' | 'Paid'

export interface SalesDocument {
  id: string
  invoice: Invoice
  type: 'Sale'
  status: DocumentStatus
  payment: PaymentStatus
  comment: string
  /** Last change, yyyy-mm-dd hh:mm:ss. */
  modified: string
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

interface DocInput {
  number: string
  date: string
  customer: Party
  lines: Invoice['lines']
  status: DocumentStatus
  payment: PaymentStatus
  time: string
  responsible: string
  comment?: string
  /** Services of the document; by default those of the sample invoice. */
  services?: Invoice['services']
}

const doc = ({ number, date, customer, lines, status, payment, time, responsible, comment = '', services = short.services }: DocInput): SalesDocument => {
  const due = new Date(`${date}T00:00:00Z`)
  due.setUTCDate(due.getUTCDate() + 10)
  return {
    id: number,
    invoice: { ...short, number, date, dueDate: due.toISOString().slice(0, 10), customer, lines, services },
    type: 'Sale',
    status,
    payment,
    comment,
    modified: `${date} ${time}`,
    responsible,
  }
}

export const SAMPLE_DOCUMENTS: SalesDocument[] = [
  doc({ number: 'SEL-00128', date: '2025-12-06', customer: short.customer, lines: short.lines, status: 'Done', payment: 'Paid', time: '18:51:35', responsible: 'Anna Kravets' }),
  doc({
    number: 'SEL-00127',
    date: '2025-12-05',
    customer: party('John Collector', 'Carrer de Mallorca, 214, 08008 Barcelona, Spain', 'ES12345678Z'),
    lines: long.lines.slice(0, 2),
    status: 'Shipped',
    payment: 'Partially paid',
    time: '12:04:10',
    responsible: 'Anna Kravets',
    comment: 'Pickup by courier',
  }),
  doc({
    number: 'SEL-00126',
    date: '2025-12-04',
    customer: party('Numis Supply GmbH', 'Kaiserstraße 12, 60311 Frankfurt am Main, Germany', 'DE811234567'),
    lines: long.lines.slice(2, 14),
    status: 'Reserved',
    payment: 'Not paid',
    time: '09:47:22',
    responsible: 'Ivan Petrov',
  }),
  doc({
    number: 'SEL-00125',
    date: '2025-12-02',
    customer: party('Aurum Auctions Ltd', '14 Bury Street, London SW1Y 6AL, United Kingdom', 'GB123456789'),
    lines: long.lines,
    status: 'Done',
    payment: 'Paid',
    time: '16:30:05',
    responsible: 'Ivan Petrov',
    comment: 'Auction LB №125',
  }),
  doc({
    number: 'SEL-00124',
    date: '2025-11-28',
    customer: party('Heritage Coins S.L.', 'Calle de Serrano, 45, 28001 Madrid, Spain', 'ESB87654321'),
    lines: long.lines.slice(5, 9),
    // No services: the Services tab of the opened document is disabled.
    services: [],
    status: 'Draft',
    payment: 'Not paid',
    time: '18:49:32',
    responsible: 'Anna Kravets',
  }),
  doc({
    number: 'SEL-00123',
    date: '2025-11-27',
    customer: party('Maya Thornton', '221 Rue de Rivoli, 75001 Paris, France', 'FR40303265045'),
    lines: long.lines.slice(10, 11),
    status: 'Done',
    payment: 'Paid',
    time: '11:15:48',
    responsible: 'Ivan Petrov',
  }),
]
