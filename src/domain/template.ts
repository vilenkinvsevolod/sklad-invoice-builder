/**
 * Invoice template — the per-organization settings of the invoice print form.
 *
 * Everything here is plain serialisable data: it can be stored in localStorage
 * now and sent to the backend later without changes. Bump TEMPLATE_VERSION and
 * add a migration in storage.ts when the shape changes.
 */

export const TEMPLATE_VERSION = 5

/* ---------- Items table ---------- */

export type ColumnKey =
  | 'index'
  | 'systemId'
  | 'article'
  | 'lotNumber'
  | 'auctionNumber'
  | 'title'
  | 'quantity'
  | 'price'
  | 'discount'
  | 'vatRate'
  | 'vatAmount'
  | 'amount'

export interface ColumnConfig {
  key: ColumnKey
  /** Header text printed on the invoice. Empty string falls back to the default label. */
  label: string
  visible: boolean
}

export interface ColumnMeta {
  defaultLabel: string
  /** Numbers are right-aligned (product rule). */
  align: 'left' | 'right'
  /** VAT-related columns are grouped in the editor (requirement: add/hide VAT columns). */
  vat?: boolean
  /** Short hint shown in the editor. */
  hint: string
}

export const COLUMN_META: Record<ColumnKey, ColumnMeta> = {
  index: { defaultLabel: '№', align: 'left', hint: 'Line number' },
  systemId: { defaultLabel: 'System ID', align: 'left', hint: 'Internal product ID' },
  article: { defaultLabel: 'Article', align: 'left', hint: 'Product article' },
  lotNumber: { defaultLabel: 'Lot №', align: 'left', hint: 'Lot number at the auction' },
  auctionNumber: { defaultLabel: 'Auction №', align: 'left', hint: 'Auction the lot was sold at' },
  title: { defaultLabel: 'Description', align: 'left', hint: 'Product title' },
  quantity: { defaultLabel: 'Quantity', align: 'right', hint: 'Number of units' },
  price: { defaultLabel: 'Price', align: 'right', hint: 'Unit price' },
  discount: { defaultLabel: 'Discount', align: 'right', hint: 'Line discount, %' },
  vatRate: { defaultLabel: 'VAT', align: 'right', vat: true, hint: 'VAT rate, %' },
  vatAmount: { defaultLabel: 'VAT amount', align: 'right', vat: true, hint: 'VAT sum of the line' },
  amount: { defaultLabel: 'Total', align: 'right', hint: 'Line total' },
}

/* ---------- Totals ---------- */

export type TotalKey = 'subtotal' | 'discount' | 'vat' | 'services' | 'servicesVat' | 'grandTotal'

export interface TotalConfig {
  key: TotalKey
  label: string
  visible: boolean
}

export const TOTAL_META: Record<TotalKey, { defaultLabel: string; hint: string; locked?: boolean }> = {
  subtotal: { defaultLabel: 'Subtotal', hint: 'Sum of all lines before discount' },
  discount: { defaultLabel: 'Discount', hint: 'Sum of line discounts' },
  vat: { defaultLabel: 'VAT', hint: 'One row per VAT rate, e.g. “VAT 21%”' },
  services: { defaultLabel: 'Services', hint: 'Services of the document: each under its own name, or one row' },
  servicesVat: { defaultLabel: 'VAT on services', hint: 'VAT of the document’s services' },
  grandTotal: { defaultLabel: 'Total', hint: 'Always shown on the invoice', locked: true },
}

/* ---------- Detail blocks ---------- */

export type ContactField = 'address' | 'email' | 'phone' | 'website'
export type CounterpartyField = 'address' | 'taxId' | 'regNumber' | 'email' | 'phone'
export type PaymentField = 'bankName' | 'bankAddress' | 'recipient' | 'iban' | 'swift'

export const CONTACT_FIELD_LABEL: Record<ContactField, string> = {
  address: 'Address',
  email: 'Email',
  phone: 'Phone',
  website: 'Website',
}

export const COUNTERPARTY_FIELD_LABEL: Record<CounterpartyField, string> = {
  address: 'Address',
  taxId: 'VAT ID',
  regNumber: 'Registration number',
  email: 'Email',
  phone: 'Phone',
}

export const PAYMENT_FIELD_DEFAULT_LABEL: Record<PaymentField, string> = {
  bankName: 'Bank',
  bankAddress: 'Bank address',
  recipient: 'Recipient',
  iban: 'Bank account number',
  swift: 'SWIFT/BIC',
}

/** Services in the totals: one row per service under its name, or one row with their sum. */
export type ServicesDisplay = 'itemized' | 'single'

/** Rate "21%", synonym from References → VAT "A", or both "A 21%". */
export type VatDisplay = 'rate' | 'code' | 'both'

export interface InvoiceTemplate {
  version: typeof TEMPLATE_VERSION
  id: string
  name: string
  isDefault: boolean
  /** ISO timestamp of the last save. */
  updatedAt: string

  /** Document heading above the items table. */
  title: string

  /** The logo itself comes from the organization settings; the template only shows or hides it. */
  logo: {
    visible: boolean
  }

  /** Seller contacts printed in the header. */
  contacts: {
    visible: boolean
    fields: Record<ContactField, boolean>
  }

  /** Customer (counterparty) block. */
  counterparty: {
    visible: boolean
    label: string
    fields: Record<CounterpartyField, boolean>
  }

  warehouse: {
    visible: boolean
    label: string
    showAddress: boolean
  }

  /** "Valid until" row: the invoice date plus a number of days. */
  validity: {
    visible: boolean
    label: string
    days: number
  }

  payment: {
    visible: boolean
    title: string
    fields: Record<PaymentField, { visible: boolean; label: string }>
  }

  columns: ColumnConfig[]
  /** Product names wrap to full length; otherwise they stay on one line and are cut with "…". */
  fullProductNames: boolean
  /** How VAT is shown in the VAT column. Totals always print the rate next to a code, so codes are decoded on the sheet. */
  vatDisplay: VatDisplay
  totals: TotalConfig[]
  servicesDisplay: ServicesDisplay

  note: {
    visible: boolean
    text: string
  }
}

/** Ids only need to be unique inside one browser profile. */
export const createId = (): string =>
  globalThis.crypto?.randomUUID?.() ?? `tpl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`

/** All columns in their natural order; hidden ones keep their place, so showing one never reorders the list. */
export function createDefaultColumns(): ColumnConfig[] {
  const hidden: ColumnKey[] = ['systemId', 'auctionNumber', 'discount', 'vatAmount']
  return (Object.keys(COLUMN_META) as ColumnKey[]).map((key) => ({
    key,
    label: COLUMN_META[key].defaultLabel,
    visible: !hidden.includes(key),
  }))
}

export function createDefaultTotals(): TotalConfig[] {
  const order: TotalKey[] = ['subtotal', 'discount', 'vat', 'services', 'servicesVat', 'grandTotal']
  const hidden: TotalKey[] = ['discount', 'servicesVat']
  return order.map((key) => ({ key, label: TOTAL_META[key].defaultLabel, visible: !hidden.includes(key) }))
}

export function createDefaultTemplate(overrides: Partial<InvoiceTemplate> = {}): InvoiceTemplate {
  return {
    version: TEMPLATE_VERSION,
    id: createId(),
    name: 'Standard invoice',
    isDefault: false,
    updatedAt: new Date().toISOString(),
    title: 'Invoice',
    logo: { visible: true },
    contacts: {
      visible: true,
      fields: { address: false, email: true, phone: true, website: false },
    },
    counterparty: {
      visible: true,
      label: 'Customer',
      fields: { address: true, taxId: false, regNumber: false, email: false, phone: false },
    },
    warehouse: { visible: false, label: 'Warehouse', showAddress: false },
    validity: { visible: true, label: 'Valid until', days: 10 },
    payment: {
      visible: true,
      title: 'Payment instructions',
      fields: {
        bankName: { visible: true, label: PAYMENT_FIELD_DEFAULT_LABEL.bankName },
        bankAddress: { visible: true, label: PAYMENT_FIELD_DEFAULT_LABEL.bankAddress },
        recipient: { visible: false, label: PAYMENT_FIELD_DEFAULT_LABEL.recipient },
        iban: { visible: true, label: PAYMENT_FIELD_DEFAULT_LABEL.iban },
        swift: { visible: true, label: PAYMENT_FIELD_DEFAULT_LABEL.swift },
      },
    },
    columns: createDefaultColumns(),
    fullProductNames: false,
    vatDisplay: 'rate',
    totals: createDefaultTotals(),
    servicesDisplay: 'itemized',
    note: { visible: true, text: 'Payment is due within 10 days. Thank you!' },
    ...overrides,
  }
}

/** Every block, field, column and total switched on — to see the whole form at once. */
export function createFullTemplate(overrides: Partial<InvoiceTemplate> = {}): InvoiceTemplate {
  const base = createDefaultTemplate()
  return {
    ...base,
    name: 'Full of fields invoice',
    logo: { visible: true },
    contacts: { visible: true, fields: { address: true, email: true, phone: true, website: true } },
    counterparty: {
      visible: true,
      label: 'Customer',
      fields: { address: true, taxId: true, regNumber: true, email: true, phone: true },
    },
    warehouse: { visible: true, label: 'Warehouse', showAddress: true },
    validity: { visible: true, label: 'Valid until', days: 10 },
    payment: {
      ...base.payment,
      visible: true,
      fields: Object.fromEntries(
        Object.entries(base.payment.fields).map(([key, field]) => [key, { ...field, visible: true }]),
      ) as InvoiceTemplate['payment']['fields'],
    },
    columns: (Object.keys(COLUMN_META) as ColumnKey[]).map((key) => ({
      key,
      label: COLUMN_META[key].defaultLabel,
      visible: true,
    })),
    fullProductNames: true,
    vatDisplay: 'code',
    totals: base.totals.map((t) => ({ ...t, visible: true })),
    note: { visible: true, text: base.note.text },
    ...overrides,
  }
}

/** Header text for a column: the custom label, or the default when cleared. */
export const columnLabel = (column: ColumnConfig): string =>
  column.label.trim() || COLUMN_META[column.key].defaultLabel

export const totalLabel = (total: TotalConfig): string => total.label.trim() || TOTAL_META[total.key].defaultLabel
