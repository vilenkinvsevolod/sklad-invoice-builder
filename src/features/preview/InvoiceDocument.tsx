import { ImageIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { calcLine, calcTotals } from '@/domain/calc'
import { currencySymbol, formatDate, formatMoney, formatPercent, formatQuantity } from '@/domain/format'
import type { Invoice, InvoiceLine } from '@/domain/invoice'
import {
  COLUMN_META,
  columnLabel,
  totalLabel,
  type ColumnKey,
  type CounterpartyField,
  type InvoiceTemplate,
  type PaymentField,
} from '@/domain/template'
import { cn } from '@/lib/cn'

/** Parts of the sheet that map to editor sections (used for highlight and click-to-edit). */
export type BlockId = 'logo' | 'contacts' | 'counterparty' | 'warehouse' | 'table' | 'totals' | 'note' | 'payment'

export interface InvoiceDocumentProps {
  template: InvoiceTemplate
  invoice: Invoice
  /** Editor only: the block of the section being edited is highlighted. */
  activeBlock?: BlockId | null
  /** Editor only: clicking a block opens its section in the settings panel. */
  onBlockClick?: (block: BlockId) => void
}

/**
 * The invoice print form, A4 (794 × 1123 px at 96 dpi).
 * Pure render of template + document: the same component prints and previews.
 */
export function InvoiceDocument({ template, invoice, activeBlock, onBlockClick }: InvoiceDocumentProps) {
  const totals = calcTotals(invoice)
  const columns = template.columns.filter((c) => c.visible)
  const symbol = currencySymbol(invoice.currency)
  // Without a discount row the subtotal is shown after discounts, so the rows still add up.
  const showDiscount = template.totals.some((t) => t.key === 'discount' && t.visible) && totals.discount > 0
  const subtotal = showDiscount ? totals.subtotal : totals.subtotal - totals.discount

  const block = (id: BlockId, children: ReactNode, className?: string) => (
    <Block id={id} active={activeBlock === id} onClick={onBlockClick} className={className}>
      {children}
    </Block>
  )

  return (
    <article className="invoice-sheet flex min-h-[1123px] w-[794px] flex-col bg-white px-12 py-12 text-[13px] leading-5 text-neutral-950 shadow-sm">
      {/* Header: logo + seller name, contacts */}
      <header className="flex items-start justify-between gap-8 border-b border-neutral-200 pb-6">
        <div className="flex min-w-0 items-center gap-4">
          {template.logo.visible && block('logo', <Logo src={template.logo.src} />, '-m-1 p-1')}
          <h1 className="text-2xl leading-8 font-normal">{invoice.seller.name}</h1>
        </div>
        {template.contacts.visible &&
          block(
            'contacts',
            <SellerContacts template={template} invoice={invoice} />,
            '-m-1 p-1 text-right text-neutral-500',
          )}
      </header>

      {/* Customer + document meta */}
      <section className="mt-8 flex items-start justify-between gap-10">
        <div className="min-w-0 flex-1">
          {template.counterparty.visible &&
            block('counterparty', <Counterparty template={template} invoice={invoice} />, '-m-1 p-1')}
        </div>
        <dl className="grid w-[240px] shrink-0 grid-cols-[auto_1fr] gap-x-6 gap-y-1">
          <dt className="text-neutral-500">Invoice</dt>
          <dd className="text-right font-medium">{invoice.number}</dd>
          <dt className="text-neutral-500">Invoice date</dt>
          <dd className="text-right font-medium">{formatDate(invoice.date)}</dd>
          <dt className="text-neutral-500">Due date</dt>
          <dd className="text-right font-medium">{formatDate(invoice.dueDate)}</dd>
          {template.warehouse.visible &&
            block(
              'warehouse',
              <>
                <dt className="text-neutral-500">{template.warehouse.label || 'Warehouse'}</dt>
                <dd className="text-right font-medium">
                  {invoice.warehouse.name}
                  {template.warehouse.showAddress && (
                    <span className="block font-normal text-neutral-500">{invoice.warehouse.address}</span>
                  )}
                </dd>
              </>,
              'col-span-2 -mx-1 grid grid-cols-subgrid px-1',
            )}
        </dl>
      </section>

      <h2 className="mt-8 text-2xl leading-8 font-normal">{template.title || 'Invoice'}</h2>

      {/* Items */}
      {block(
        'table',
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-neutral-100 text-xs text-neutral-500">
              {columns.map((c) => (
                <th
                  key={c.key}
                  scope="col"
                  className={cn(
                    'px-2 py-2.5 font-normal',
                    COLUMN_META[c.key].align === 'right' ? 'text-right' : 'text-left',
                  )}
                >
                  {columnLabel(c)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {invoice.lines.map((line, i) => (
              <tr key={line.id} className="border-b border-neutral-200 text-xs">
                {columns.map((c) => (
                  <td
                    key={c.key}
                    className={cn(
                      'px-2 py-2.5 align-top',
                      COLUMN_META[c.key].align === 'right' && 'text-right whitespace-nowrap',
                    )}
                  >
                    {cellValue(c.key, line, i, invoice.pricesIncludeVat)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>,
        'mt-4 -mx-1 px-1',
      )}

      {/* Totals — the grand total is always printed */}
      {block(
        'totals',
        <dl className="ml-auto w-[320px]">
          {template.totals.map((t) => {
            if (!t.visible) return null
            const label = totalLabel(t)
            switch (t.key) {
              case 'subtotal':
                return <TotalRow key={t.key} label={`${label}, ${invoice.currency}`} value={formatMoney(subtotal)} />
              case 'discount':
                return showDiscount ? <TotalRow key={t.key} label={label} value={formatMoney(-totals.discount)} /> : null
              case 'vat':
                return totals.vat.map((v) => (
                  <TotalRow
                    key={`vat-${v.rate}`}
                    label={`${label} ${formatPercent(v.rate)}${invoice.pricesIncludeVat ? ' (incl.)' : ''}`}
                    value={formatMoney(v.amount)}
                  />
                ))
              case 'shipping':
                return <TotalRow key={t.key} label={label} value={formatMoney(totals.shipping)} />
              case 'insurance':
                return <TotalRow key={t.key} label={label} value={formatMoney(totals.insurance)} />
              case 'grandTotal':
                return (
                  <div key={t.key} className="mt-2 flex justify-between gap-4 border-t border-neutral-950 px-2 pt-3 text-sm font-medium uppercase">
                    <dt>{`${label} ${symbol}`}</dt>
                    <dd>{formatMoney(totals.grandTotal)}</dd>
                  </div>
                )
            }
          })}
        </dl>,
        'mt-8 -mx-1 px-1 py-1',
      )}

      {template.note.visible && template.note.text.trim() && block('note', <p className="font-medium">{template.note.text}</p>, '-mx-1 mt-10 -mb-1 p-1')}

      {template.payment.visible && block('payment', <Payment template={template} invoice={invoice} />, '-mx-1 mt-6 -mb-1 p-1')}
    </article>
  )
}

/* ---------- Parts ---------- */

interface BlockProps {
  id: BlockId
  active: boolean
  onClick?: (id: BlockId) => void
  className?: string
  children: ReactNode
}

function Block({ id, active, onClick, className, children }: BlockProps) {
  const interactive = Boolean(onClick)
  return (
    <div
      data-block={id}
      onClick={interactive ? () => onClick?.(id) : undefined}
      className={cn(
        'rounded-lg transition-colors',
        interactive && 'cursor-pointer hover:bg-sky-50/60',
        active && 'bg-accent-strong/60 hover:bg-accent-strong/60',
        className,
      )}
    >
      {children}
    </div>
  )
}

function Logo({ src }: { src: string | null }) {
  if (src) return <img src={src} alt="Company logo" className="max-h-14 max-w-[180px] object-contain" />
  // Empty slot: visible while editing, never printed.
  return (
    <div className="no-print flex size-14 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500" title="No logo uploaded">
      <ImageIcon className="size-5" />
    </div>
  )
}

function SellerContacts({ template, invoice }: { template: InvoiceTemplate; invoice: Invoice }) {
  const { fields } = template.contacts
  const s = invoice.seller
  const rows = [
    fields.address && s.address,
    fields.email && s.email,
    fields.phone && s.phone,
    fields.website && s.website,
  ].filter((v): v is string => Boolean(v))
  if (!rows.length) return <span className="no-print italic">No contact fields selected</span>
  return (
    <div className="flex max-w-[260px] flex-col">
      {rows.map((r) => (
        <span key={r}>{r}</span>
      ))}
    </div>
  )
}

const COUNTERPARTY_PREFIX: Partial<Record<CounterpartyField, string>> = {
  taxId: 'VAT ID: ',
  regNumber: 'Reg. №: ',
}

function Counterparty({ template, invoice }: { template: InvoiceTemplate; invoice: Invoice }) {
  const c = invoice.customer
  const order: CounterpartyField[] = ['address', 'taxId', 'regNumber', 'email', 'phone']
  return (
    <div className="max-w-[400px]">
      <p className="text-xs text-neutral-500">{template.counterparty.label || 'Customer'}</p>
      <p className="mt-1 font-medium">{c.name}</p>
      {order.map((field) => {
        const value = c[field]
        if (!template.counterparty.fields[field] || !value) return null
        return (
          <p key={field} className="text-neutral-500">
            {COUNTERPARTY_PREFIX[field] ?? ''}
            {value}
          </p>
        )
      })}
    </div>
  )
}

function Payment({ template, invoice }: { template: InvoiceTemplate; invoice: Invoice }) {
  const order: PaymentField[] = ['bankName', 'bankAddress', 'recipient', 'iban', 'swift']
  const rows = order.filter((f) => template.payment.fields[f].visible)
  return (
    <div>
      <p>{template.payment.title}</p>
      {rows.length > 0 && (
        <dl className="mt-1 grid grid-cols-[160px_1fr] gap-x-4 gap-y-0.5">
          {rows.map((field) => (
            <div key={field} className="contents">
              <dt className="text-neutral-500">{template.payment.fields[field].label}:</dt>
              <dd>{invoice.bank[field]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-2 py-1.5">
      <dt className="text-neutral-500">{label}</dt>
      <dd>{value}</dd>
    </div>
  )
}

function cellValue(key: ColumnKey, line: InvoiceLine, index: number, pricesIncludeVat: boolean): ReactNode {
  switch (key) {
    case 'index':
      return index + 1
    case 'systemId':
      return line.systemId
    case 'article':
      return line.article
    case 'lotNumber':
      return line.lotNumber
    case 'auctionNumber':
      return line.auctionNumber
    case 'title':
      return line.title
    case 'quantity':
      return formatQuantity(line.quantity)
    case 'unit':
      return line.unit
    case 'price':
      return formatMoney(line.price)
    case 'discount':
      return line.discountPercent ? formatPercent(line.discountPercent) : '—'
    case 'vatRate':
      return formatPercent(line.vatRate)
    case 'vatAmount':
      return formatMoney(calcLine(line, pricesIncludeVat).vatAmount)
    case 'amount':
      return formatMoney(calcLine(line, pricesIncludeVat).amount)
  }
}
