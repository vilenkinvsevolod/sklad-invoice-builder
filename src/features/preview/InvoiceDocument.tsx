import { ImageIcon } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { calcLine, calcTotals, type InvoiceTotals } from '@/domain/calc'
import { addDays, currencySymbol, formatDate, formatMoney, formatPercent, formatQuantity } from '@/domain/format'
import type { Invoice, InvoiceLine } from '@/domain/invoice'
import {
  COLUMN_META,
  columnLabel,
  totalLabel,
  type ColumnConfig,
  type ColumnKey,
  type CounterpartyField,
  type InvoiceTemplate,
  type PaymentField,
} from '@/domain/template'
import { cn } from '@/lib/cn'
import { SHEET } from './sheet'
import { paginate, type Measurements, type Page, type PartKey } from './paginate'

/** Parts of the sheet that map to editor sections (used for highlight and click-to-edit). */
export type BlockId = 'logo' | 'contacts' | 'counterparty' | 'validity' | 'warehouse' | 'table' | 'totals' | 'note' | 'payment'

export interface InvoicePagesProps {
  template: InvoiceTemplate
  invoice: Invoice
  /** Editor only: the block of the section being edited is highlighted. */
  activeBlock?: BlockId | null
  /** Editor only: clicking a block opens its section in the settings panel. */
  onBlockClick?: (block: BlockId) => void
  /** Thumbnails show the first page only. */
  maxPages?: number
}

/**
 * The invoice print form split into A4 pages (794 × 1123 px at 96 dpi).
 *
 * The whole document is rendered once off-screen to measure every part, then laid out
 * page by page: the table header repeats on each page, a row never splits, and totals,
 * note and payment details move to the next page as a whole. Preview and print use the
 * same pages, so what you see is what is printed.
 */
export function InvoicePages({ template, invoice, activeBlock, onBlockClick, maxPages }: InvoicePagesProps) {
  const measureRef = useRef<HTMLDivElement>(null)
  const [layout, setLayout] = useState<{ pages: Page[]; colWidths: number[] } | null>(null)
  const [remeasure, setRemeasure] = useState(0)
  const bump = useCallback(() => setRemeasure((n) => n + 1), [])

  const ctx = buildContext(template, invoice)

  useLayoutEffect(() => {
    const root = measureRef.current
    if (!root) return
    const height = (part: PartKey) => (root.querySelector(`[data-part="${part}"]`) as HTMLElement | null)?.offsetHeight ?? 0
    const thead = root.querySelector('thead') as HTMLElement | null
    const rows = [...root.querySelectorAll<HTMLElement>('tbody tr')]
    const measurements: Measurements = {
      parts: {
        header: height('header'),
        meta: height('meta'),
        title: height('title'),
        totals: height('totals'),
        note: height('note'),
        payment: height('payment'),
      },
      tableGap: 16,
      thead: thead?.offsetHeight ?? 0,
      rows: rows.map((r) => r.offsetHeight),
    }
    const colWidths = [...root.querySelectorAll<HTMLElement>('thead th')].map((th) => th.getBoundingClientRect().width)
    setLayout({ pages: paginate(measurements, SHEET.height - SHEET.paddingY * 2 - SHEET.footer), colWidths })
  }, [template, invoice, remeasure])

  // Web fonts change text metrics once they load.
  useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && bump())
    return () => {
      alive = false
    }
  }, [bump])

  const pages = layout?.pages ?? []
  const shown = maxPages ? pages.slice(0, maxPages) : pages

  return (
    <>
      {/* Off-screen copy used only for measuring. */}
      <div ref={measureRef} aria-hidden className="invoice-measure pointer-events-none invisible absolute top-0 left-0 -z-10">
        <SheetFrame>
          <FullDocument ctx={ctx} onImageLoad={bump} />
        </SheetFrame>
      </div>

      {shown.map((page, i) => (
        <SheetFrame key={i} fixedHeight footer={pages.length > 1 ? `Page ${i + 1} of ${pages.length}` : undefined}>
          {page.map((item) =>
            item.type === 'rows' ? (
              <Block key={`rows-${item.from}`} id="table" active={activeBlock === 'table'} onClick={onBlockClick} className={cn('-mx-1 px-1', item.gap && 'mt-4')}>
                <ItemsTable ctx={ctx} from={item.from} to={item.to} colWidths={layout?.colWidths} />
              </Block>
            ) : (
              <Part key={item.key} part={item.key} ctx={ctx} activeBlock={activeBlock} onBlockClick={onBlockClick} />
            ),
          )}
        </SheetFrame>
      ))}
    </>
  )
}

/* ---------- Document model ---------- */

interface DocContext {
  template: InvoiceTemplate
  invoice: Invoice
  totals: InvoiceTotals
  columns: ColumnConfig[]
  showDiscount: boolean
  subtotal: number
}

function buildContext(template: InvoiceTemplate, invoice: Invoice): DocContext {
  const totals = calcTotals(invoice)
  // Without a discount row the subtotal is shown after discounts, so the rows still add up.
  const showDiscount = template.totals.some((t) => t.key === 'discount' && t.visible) && totals.discount > 0
  return {
    template,
    invoice,
    totals,
    columns: template.columns.filter((c) => c.visible),
    showDiscount,
    subtotal: showDiscount ? totals.subtotal : totals.subtotal - totals.discount,
  }
}

/* ---------- Sheet ---------- */

function SheetFrame({ children, fixedHeight, footer }: { children: ReactNode; fixedHeight?: boolean; footer?: string }) {
  return (
    <article
      className={cn(
        'invoice-sheet relative flex flex-col bg-white text-[13px] leading-5 text-neutral-950',
        fixedHeight && 'overflow-hidden shadow-sm',
      )}
      style={{
        width: SHEET.width,
        height: fixedHeight ? SHEET.height : undefined,
        padding: `${SHEET.paddingY}px ${SHEET.paddingX}px`,
      }}
    >
      {children}
      {footer && (
        <footer className="absolute right-12 bottom-8 text-[11px] text-neutral-400" style={{ height: SHEET.footer - 12 }}>
          {footer}
        </footer>
      )}
    </article>
  )
}

function FullDocument({ ctx, onImageLoad }: { ctx: DocContext; onImageLoad: () => void }) {
  return (
    <>
      <Part part="header" ctx={ctx} onImageLoad={onImageLoad} />
      <Part part="meta" ctx={ctx} />
      <Part part="title" ctx={ctx} />
      <div className="mt-4">
        <ItemsTable ctx={ctx} from={0} to={ctx.invoice.lines.length} />
      </div>
      <Part part="totals" ctx={ctx} />
      <Part part="note" ctx={ctx} />
      <Part part="payment" ctx={ctx} />
    </>
  )
}

interface PartProps {
  part: PartKey
  ctx: DocContext
  activeBlock?: BlockId | null
  onBlockClick?: (block: BlockId) => void
  onImageLoad?: () => void
}

/** One unbreakable piece of the sheet. Spacing is padding, so measured height includes it. */
function Part({ part, ctx, activeBlock, onBlockClick, onImageLoad }: PartProps) {
  const { template, invoice } = ctx
  const block = (id: BlockId, children: ReactNode, className?: string) => (
    <Block id={id} active={activeBlock === id} onClick={onBlockClick} className={className}>
      {children}
    </Block>
  )

  switch (part) {
    case 'header':
      return (
        <header data-part="header" className="flex items-start justify-between gap-8 border-b border-neutral-200 pb-6">
          <div className="flex min-w-0 items-center gap-4">
            {template.logo.visible && block('logo', <Logo src={invoice.seller.logo} onLoad={onImageLoad} />, '-m-1 p-1')}
            <h1 className="text-2xl leading-8 font-normal">{invoice.seller.name}</h1>
          </div>
          {template.contacts.visible &&
            block('contacts', <SellerContacts ctx={ctx} />, '-m-1 p-1 text-right text-neutral-500')}
        </header>
      )

    case 'meta':
      return (
        <section data-part="meta" className="flex items-start justify-between gap-10 pt-8">
          <div className="min-w-0 flex-1">
            {template.counterparty.visible && block('counterparty', <Counterparty ctx={ctx} />, '-m-1 p-1')}
          </div>
          <dl className="grid w-[240px] shrink-0 grid-cols-[auto_1fr] gap-x-6 gap-y-1">
            <dt className="text-neutral-500">Invoice</dt>
            <dd className="text-right font-medium">{invoice.number}</dd>
            <dt className="text-neutral-500">Invoice date</dt>
            <dd className="text-right font-medium">{formatDate(invoice.date)}</dd>
            {template.validity.visible &&
              block(
                'validity',
                <>
                  <dt className="text-neutral-500 [overflow-wrap:anywhere]">{template.validity.label || 'Valid until'}</dt>
                  <dd className="text-right font-medium">{formatDate(addDays(invoice.date, template.validity.days))}</dd>
                </>,
                'col-span-2 -mx-1 grid grid-cols-subgrid px-1',
              )}
            {template.warehouse.visible &&
              block(
                'warehouse',
                <>
                  <dt className="text-neutral-500 [overflow-wrap:anywhere]">{template.warehouse.label || 'Warehouse'}</dt>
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
      )

    case 'title':
      return (
        <div data-part="title" className="pt-8">
          <h2 className="text-2xl leading-8 font-normal [overflow-wrap:anywhere]">{template.title || 'Invoice'}</h2>
        </div>
      )

    case 'totals':
      return (
        <div data-part="totals" className="pt-8">
          {block('totals', <Totals ctx={ctx} />, '-mx-1 px-1 py-1')}
        </div>
      )

    case 'note':
      if (!template.note.visible || !template.note.text.trim()) return null
      return (
        <div data-part="note" className="pt-10">
          {block('note', <p className="font-medium [overflow-wrap:anywhere]">{template.note.text}</p>, '-m-1 p-1')}
        </div>
      )

    case 'payment':
      if (!template.payment.visible) return null
      return (
        <div data-part="payment" className="pt-6">
          {block('payment', <Payment ctx={ctx} />, '-m-1 p-1')}
        </div>
      )
  }
}

/* ---------- Blocks ---------- */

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
        'rounded-lg transition-colors duration-200 ease-snappy',
        interactive && 'cursor-pointer hover:bg-sky-50/70',
        active && 'bg-accent-strong/60 hover:bg-accent-strong/60',
        className,
      )}
    >
      {children}
    </div>
  )
}

function Logo({ src, onLoad }: { src?: string; onLoad?: () => void }) {
  if (src) return <img src={src} alt="Company logo" onLoad={onLoad} className="max-h-14 max-w-[180px] object-contain" />
  // The organization has no logo yet: an empty slot while editing, nothing on paper.
  return (
    <div className="no-print flex size-14 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500" title="No logo in the organization settings">
      <ImageIcon className="size-5" />
    </div>
  )
}

function SellerContacts({ ctx }: { ctx: DocContext }) {
  const { fields } = ctx.template.contacts
  const s = ctx.invoice.seller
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

function Counterparty({ ctx }: { ctx: DocContext }) {
  const c = ctx.invoice.customer
  const { counterparty } = ctx.template
  const order: CounterpartyField[] = ['address', 'taxId', 'regNumber', 'email', 'phone']
  return (
    <div className="max-w-[400px]">
      <p className="text-xs text-neutral-500 [overflow-wrap:anywhere]">{counterparty.label || 'Customer'}</p>
      <p className="mt-1 font-medium">{c.name}</p>
      {order.map((field) => {
        const value = c[field]
        if (!counterparty.fields[field] || !value) return null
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

const NO_WRAP = new Set<ColumnKey>(['systemId', 'article', 'lotNumber', 'auctionNumber'])

function ItemsTable({ ctx, from, to, colWidths }: { ctx: DocContext; from: number; to: number; colWidths?: number[] }) {
  const { columns, invoice } = ctx
  // Pages share the column widths measured on the full table, so columns line up across pages.
  const fixed = Boolean(colWidths && colWidths.length === columns.length)
  // With most columns on, a denser table still fits A4 without breaking header words.
  const dense = columns.length >= 11
  const cellX = dense ? 'px-1.5' : 'px-2'
  return (
    <table className={cn('w-full border-collapse', fixed && 'table-fixed')}>
      {fixed && (
        <colgroup>
          {colWidths!.map((w, i) => (
            <col key={i} style={{ width: w }} />
          ))}
        </colgroup>
      )}
      <thead>
        <tr className={cn('bg-neutral-100 text-neutral-500', dense ? 'text-[11px]' : 'text-xs')}>
          {columns.map((c) => (
            <th
              key={c.key}
              scope="col"
              className={cn(
                cellX,
                'py-2.5 align-bottom font-normal',
                // Headers stay on one line; with most columns on they may wrap between words.
                !dense && 'whitespace-nowrap',
                COLUMN_META[c.key].align === 'right' ? 'text-right' : 'text-left',
              )}
            >
              {columnLabel(c)}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {invoice.lines.slice(from, to).map((line, i) => (
          <tr key={line.id} className={cn('border-b border-neutral-200', dense ? 'text-[11px]' : 'text-xs')}>
            {columns.map((c) => (
              <td
                key={c.key}
                className={cn(
                  cellX,
                  'py-2.5 align-top',
                  COLUMN_META[c.key].align === 'right' && 'text-right whitespace-nowrap',
                  // Identifiers never break across lines.
                  NO_WRAP.has(c.key) && 'whitespace-nowrap',
                  // One line by default, cut with "…"; "Show full product names" lets it wrap.
                  // The name column always takes the free width, so the table keeps its layout when the setting changes.
                  c.key === 'title' && 'w-full',
                  c.key === 'title' && !ctx.template.fullProductNames && 'max-w-0 truncate',
                )}
                title={c.key === 'title' && !ctx.template.fullProductNames ? line.title : undefined}
              >
                {cellValue(c.key, line, from + i, ctx)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

function Totals({ ctx }: { ctx: DocContext }) {
  const { template, invoice, totals, showDiscount, subtotal } = ctx
  return (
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
                label={`${label} ${vatTotalMark(v.rate, ctx)}${invoice.pricesIncludeVat ? ' (incl.)' : ''}`}
                value={formatMoney(v.amount)}
              />
            ))
          case 'services':
            // A document without services prints no service rows.
            if (invoice.services.length === 0) return null
            return template.servicesDisplay === 'single' ? (
              <TotalRow key={t.key} label={label} value={formatMoney(totals.services)} />
            ) : (
              invoice.services.map((s) => <TotalRow key={`service-${s.id}`} label={s.name} value={formatMoney(s.amount)} />)
            )
          case 'servicesVat':
            if (invoice.services.length === 0) return null
            return (
              <TotalRow
                key={t.key}
                label={`${label}${invoice.pricesIncludeVat ? ' (incl.)' : ''}`}
                value={formatMoney(totals.servicesVat)}
              />
            )
          case 'grandTotal':
            return (
              <div key={t.key} className="mt-2 flex justify-between gap-4 border-t border-neutral-950 px-2 pt-3 text-sm font-medium uppercase">
                <dt className="[overflow-wrap:anywhere]">{`${label} ${currencySymbol(invoice.currency)}`}</dt>
                <dd className="whitespace-nowrap">{formatMoney(totals.grandTotal)}</dd>
              </div>
            )
        }
      })}
    </dl>
  )
}

function TotalRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4 px-2 py-1.5">
      <dt className="min-w-0 text-neutral-500 [overflow-wrap:anywhere]">{label}</dt>
      <dd className="whitespace-nowrap">{value}</dd>
    </div>
  )
}

function Payment({ ctx }: { ctx: DocContext }) {
  const { payment } = ctx.template
  const order: PaymentField[] = ['bankName', 'bankAddress', 'recipient', 'iban', 'swift']
  const rows = order.filter((f) => payment.fields[f].visible)
  return (
    <div>
      <p className="[overflow-wrap:anywhere]">{payment.title}</p>
      {rows.length > 0 && (
        <dl className="mt-1 grid grid-cols-[160px_1fr] gap-x-4 gap-y-0.5">
          {rows.map((field) => (
            <div key={field} className="contents">
              <dt className="min-w-0 text-neutral-500 [overflow-wrap:anywhere]">{payment.fields[field].label}:</dt>
              <dd>{ctx.invoice.bank[field]}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  )
}

/** VAT in the table as the template shows it: "21%", "A" or "A 21%". A rate without a synonym is printed as a percentage. */
function vatMark(rate: number, ctx: DocContext): string {
  const code = ctx.invoice.vatCodes[rate]
  const percent = formatPercent(rate)
  if (!code || ctx.template.vatDisplay === 'rate') return percent
  return ctx.template.vatDisplay === 'code' ? code : `${code} ${percent}`
}

/** Totals decode the synonyms: "VAT A 21%" whenever synonyms are printed in the table. */
function vatTotalMark(rate: number, ctx: DocContext): string {
  const code = ctx.invoice.vatCodes[rate]
  const percent = formatPercent(rate)
  return code && ctx.template.vatDisplay !== 'rate' ? `${code} ${percent}` : percent
}

function cellValue(key: ColumnKey, line: InvoiceLine, index: number, ctx: DocContext): ReactNode {
  const { pricesIncludeVat } = ctx.invoice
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
    case 'price':
      return formatMoney(line.price)
    case 'discount':
      return line.discountPercent ? formatPercent(line.discountPercent) : '—'
    case 'vatRate':
      return vatMark(line.vatRate, ctx)
    case 'vatAmount':
      return formatMoney(calcLine(line, pricesIncludeVat).vatAmount)
    case 'amount':
      return formatMoney(calcLine(line, pricesIncludeVat).amount)
  }
}
