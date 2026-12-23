import * as CheckboxPrimitive from '@radix-ui/react-checkbox'
import {
  ArrowDown,
  ArrowUp,
  CalendarDays,
  Check,
  ChevronDown,
  CircleDollarSign,
  Copy,
  Download,
  Filter,
  Minus,
  MoreVertical,
  PackageCheck,
  Plus,
  Printer,
  Search,
  Settings,
  SquarePen,
  Trash2,
} from 'lucide-react'
import { useCallback, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent, type ReactNode } from 'react'
import { calcLine, calcTotals } from '@/domain/calc'
import { formatDate, formatMoney, formatPercent, formatQuantity, formatShortDate } from '@/domain/format'
import type { DocumentStatus, PaymentStatus, SalesDocument } from '@/domain/sampleDocuments'
import { cn } from '@/lib/cn'
import { useDismiss } from '@/lib/useDismiss'
import { usePresence } from '@/lib/usePresence'
import { ColumnsPanel } from './ColumnsPanel'
import { isColumnPrefs, isWidths, useStoredState, type ColumnPrefs, type SortDir, type SortState } from './columnPrefs'

/**
 * Sales invoices list, laid out as in the live product (Sales → Sales invoice):
 * toolbar card, a header row and one card per document. Print is wired —
 * from the row menu or from the toolbar for the selected document; the other actions are shown for context.
 */

interface DocumentsListPageProps {
  documents: SalesDocument[]
  onPrint: (doc: SalesDocument) => void
}

const NOT_IN_PROTOTYPE = 'Not part of the prototype'

const STATUS_STYLE: Record<DocumentStatus, string> = {
  Draft: 'bg-muted text-muted-foreground',
  Reserved: 'bg-warning-subtle text-warning',
  Shipped: 'bg-accent text-accent-foreground',
  Done: 'bg-success-soft text-success',
}

const PAYMENT_STYLE: Record<PaymentStatus, string> = {
  'Not paid': 'text-destructive',
  'Partially paid': 'text-payment-partial',
  Paid: 'text-success',
}

interface Column {
  key: string
  label: string
  width: number
  align?: 'right'
  /** Can't be hidden in the Columns panel. */
  locked?: boolean
  /** Value to sort by; a column without one can't be sorted. */
  sortValue?: (d: SalesDocument) => string | number
  render: (d: SalesDocument) => ReactNode
}

const COLUMNS: Column[] = [
  {
    key: 'number',
    label: '№',
    width: 104,
    locked: true,
    sortValue: (d) => d.invoice.number,
    // Looks and behaves like a link to the document; opening a document is not in the prototype.
    render: (d) => (
      <span title={NOT_IN_PROTOTYPE} className="cursor-pointer truncate text-primary underline-offset-2 hover:underline">
        {d.invoice.number}
      </span>
    ),
  },
  { key: 'date', label: 'Date', width: 96, sortValue: (d) => d.invoice.date, render: (d) => formatDate(d.invoice.date) },
  {
    key: 'status',
    label: 'Status',
    width: 116,
    sortValue: (d) => STATUSES.indexOf(d.status),
    render: (d) => (
      <span title={NOT_IN_PROTOTYPE} className={cn('inline-flex h-5 items-center gap-0.5 rounded-full pr-1.5 pl-2 text-xs', STATUS_STYLE[d.status])}>
        {d.status}
        <ChevronDown className="size-3" />
      </span>
    ),
  },
  { key: 'type', label: 'Type', width: 64, render: (d) => d.type },
  { key: 'counterparty', label: 'Counterparty', width: 160, sortValue: (d) => d.invoice.customer.name, render: (d) => d.invoice.customer.name },
  { key: 'warehouse', label: 'Warehouse', width: 120, render: (d) => d.invoice.warehouse.name },
  {
    key: 'units',
    label: 'Qty (pcs)',
    width: 112,
    align: 'right',
    sortValue: (d) => totalPieces(d),
    // Total pieces in the document, so its size is clear without opening it.
    render: (d) => formatQuantity(totalPieces(d)),
  },
  {
    key: 'amount',
    label: 'Amount',
    width: 112,
    align: 'right',
    sortValue: (d) => calcTotals(d.invoice).grandTotal,
    render: (d) => formatMoney(calcTotals(d.invoice).grandTotal),
  },
  { key: 'currency', label: 'Curr.', width: 48, render: (d) => d.invoice.currency },
  {
    key: 'payment',
    label: 'Payment',
    width: 120,
    render: (d) => (
      <span className={cn('flex items-center gap-1.5 text-xs font-medium', PAYMENT_STYLE[d.payment])}>
        <span className="size-1.5 rounded-full bg-current" />
        {d.payment}
      </span>
    ),
  },
  { key: 'comment', label: 'Comment', width: 140, render: (d) => d.comment },
  {
    key: 'modified',
    label: 'Modified',
    width: 168,
    sortValue: (d) => d.modified,
    render: (d) => {
      const [date = '', time = ''] = d.modified.split(' ')
      return `${formatShortDate(date)} ${time}`
    },
  },
  { key: 'responsible', label: 'Responsible', width: 120, render: (d) => d.responsible },
]

const STATUSES: DocumentStatus[] = ['Draft', 'Reserved', 'Shipped', 'Done']
const PAYMENTS: PaymentStatus[] = ['Not paid', 'Partially paid', 'Paid']

function totalPieces(d: SalesDocument) {
  return d.invoice.lines.reduce((sum, l) => sum + l.quantity, 0)
}

const COLUMN_KEYS = COLUMNS.map((c) => c.key)
/** As in the live product: newest documents first. */
const DEFAULT_PREFS: ColumnPrefs = { order: COLUMN_KEYS, hidden: [], pinned: [], sort: { key: 'date', dir: 'desc' } }
/** Width of the checkbox and chevron cells at the start of each row; pinned columns stick right after them. */
const LEAD_WIDTH = 72
const MIN_WIDTH = 48
/** A sortable column keeps room for its label and the 32px sort button. */
const MIN_SORTABLE_WIDTH = 72

function compareDocs(a: SalesDocument, b: SalesDocument, column: Column, dir: SortDir) {
  const va = column.sortValue!(a)
  const vb = column.sortValue!(b)
  const r = typeof va === 'number' && typeof vb === 'number' ? va - vb : String(va).localeCompare(String(vb), undefined, { numeric: true })
  return dir === 'asc' ? r : -r
}

export function DocumentsListPage({ documents, onPrint }: DocumentsListPageProps) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState<DocumentStatus | ''>('')
  const [payment, setPayment] = useState<PaymentStatus | ''>('')
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  // The row last clicked: highlighted so the eye doesn't lose it, as in the live product.
  const [active, setActive] = useState<string | null>(null)
  const [prefs, setPrefs] = useStoredState('sklad.documents.columns', DEFAULT_PREFS, isColumnPrefs(COLUMN_KEYS))
  const [widths, setWidths] = useStoredState<Record<string, number>>('sklad.documents.widths', {}, isWidths)
  // Sorting can be reversed from the header but not switched off; it starts from the default saved in the panel.
  const [sort, setSort] = useState<SortState>(prefs.sort)
  const [panelOpen, setPanelOpen] = useState(false)
  // The visible width of the list, without its scrollbar, for the cards of opened documents (see DocumentLines).
  // CSS can't give it: container units count the scrollbar in, and the list scrolls in both directions.
  const listRef = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    const el = listRef.current
    if (!el) return
    const update = () => el.style.setProperty('--list-width', `${el.clientWidth}px`)
    update()
    const observer = new ResizeObserver(update)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase()
    const column = COLUMNS.find((c) => c.key === sort.key && c.sortValue)
    const filtered = documents.filter(
      (d) =>
        (!status || d.status === status) &&
        (!payment || d.payment === payment) &&
        (!q || [d.invoice.number, d.invoice.customer.name, d.comment, d.responsible].some((v) => v.toLowerCase().includes(q))),
    )
    return column ? [...filtered].sort((a, b) => compareDocs(a, b, column, sort.dir)) : filtered
  }, [documents, query, status, payment, sort])

  // Shown columns: pinned ones first (in the saved order), each pinned one sticks after the columns pinned before it.
  const columns = useMemo(() => {
    const byKey = new Map(COLUMNS.map((c) => [c.key, c]))
    const visible = prefs.order.map((k) => byKey.get(k)!).filter((c) => !prefs.hidden.includes(c.key))
    const pinned = visible.filter((c) => prefs.pinned.includes(c.key))
    let left = LEAD_WIDTH
    const placed = [...pinned, ...visible.filter((c) => !prefs.pinned.includes(c.key))].map((c) => {
      const width = widths[c.key] ?? c.width
      const isPinned = prefs.pinned.includes(c.key)
      const stickLeft = isPinned ? left : undefined
      if (isPinned) left += width
      return { column: c, width, stickLeft, lastPinned: false }
    })
    const last = placed[pinned.length - 1]
    if (last) last.lastPinned = true
    return placed
  }, [prefs, widths])

  const resize = useCallback(
    (key: string, width: number | null) =>
      setWidths((w) => {
        const next = { ...w }
        if (width === null) delete next[key]
        else next[key] = width
        return next
      }),
    [setWidths],
  )

  const toggle = (set: Set<string>, id: string) => {
    const next = new Set(set)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    return next
  }

  const selectedShown = shown.filter((d) => selected.has(d.id))
  const allChecked = shown.length > 0 && selectedShown.length === shown.length
  const printTarget = selectedShown.length === 1 ? selectedShown[0] : undefined
  const allOpen = shown.length > 0 && shown.every((d) => expanded.has(d.id))

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-col gap-2 p-5">
      <h1 className="text-sm">Sales Invoice</h1>

      <div className="flex flex-wrap items-center gap-2 rounded-[12px] border border-border bg-card p-3">
        <span
          title={NOT_IN_PROTOTYPE}
          className="inline-flex h-9 cursor-default items-center gap-2 rounded-[var(--radius-control)] bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          <Plus className="size-4" />
          New Document
        </span>
        <ToolIcon label="Filters">
          <Filter />
        </ToolIcon>
        <label className="flex h-9 w-[22.5rem] items-center gap-2 rounded-[var(--radius-control)] border border-border bg-background px-3 focus-within:border-ring">
          <Search className="size-4 shrink-0 text-muted-foreground" />
          <span className="sr-only">Search documents</span>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground"
          />
        </label>
        <Divider />
        <FilterSelect label="Status" value={status} onChange={setStatus} all="All statuses" options={STATUSES} />
        <FilterSelect label="Payment" value={payment} onChange={setPayment} all="All payments" options={PAYMENTS} />
        <ToolIcon label="Period">
          <CalendarDays />
        </ToolIcon>
        <Divider />
        <ToolIcon label="Payment">
          <CircleDollarSign />
        </ToolIcon>
        <ToolIcon label="Shipment">
          <PackageCheck />
        </ToolIcon>
        <ToolIcon label="Edit">
          <SquarePen />
        </ToolIcon>
        <ToolIcon label="Copy">
          <Copy />
        </ToolIcon>
        <ToolIcon label="Export to Excel">
          <Download />
        </ToolIcon>
        <ToolIcon
          label={printTarget ? `Print selected: ${printTarget.invoice.number}` : 'Print — select one document'}
          onClick={printTarget ? () => onPrint(printTarget) : undefined}
          disabled={!printTarget}
        >
          <Printer />
        </ToolIcon>
        <ToolIcon label="Move to bin" destructive>
          <Trash2 />
        </ToolIcon>
      </div>

      {/* Row actions sit in the row when the list is wide enough, otherwise they fold into ⋮.
          The list scrolls on its own, so the column header and the row of an opened document can stick to its top. */}
      <div ref={listRef} className="@container min-h-0 flex-1 overflow-auto pb-1">
        <div role="table" aria-label="Sales invoices" className="flex min-w-max flex-col gap-1">
          {/* The page-coloured strip under the header fills the gap above a stuck document row, so rows don't show through. */}
          <div className="sticky top-0 z-20 -mb-1 bg-page pb-1">
            <div role="row" className="flex h-9 items-center overflow-clip rounded-[12px] border border-border bg-muted text-muted-foreground">
              <Cell width={36} className="sticky left-0 z-[2] justify-center bg-inherit">
                <RowCheck
                  label="Select all documents"
                  checked={allChecked ? true : selectedShown.length > 0 ? 'indeterminate' : false}
                  onChange={() => setSelected(allChecked ? new Set() : new Set(shown.map((d) => d.id)))}
                />
              </Cell>
              <Cell width={36} className="sticky left-9 z-[2] justify-center bg-inherit">
                <button
                  type="button"
                  aria-expanded={allOpen}
                  aria-label={allOpen ? 'Hide products of all documents' : 'Show products of all documents'}
                  title={allOpen ? 'Collapse all' : 'Expand all'}
                  onClick={() => setExpanded(allOpen ? new Set() : new Set(shown.map((d) => d.id)))}
                  disabled={shown.length === 0}
                  className="flex size-6 items-center justify-center rounded-md hover:bg-background disabled:opacity-50"
                >
                  <ChevronDown className={cn('size-4 transition-transform duration-200 ease-snappy', allOpen && 'rotate-180')} />
                </button>
              </Cell>
              {columns.map(({ column: c, width, stickLeft, lastPinned }) => (
                <HeaderCell
                  key={c.key}
                  column={c}
                  width={width}
                  stickLeft={stickLeft}
                  lastPinned={lastPinned}
                  sort={sort.key === c.key ? sort.dir : undefined}
                  // Sorting is never switched off: a click on the sorted column reverses it, on another one sorts by it ascending.
                  onSort={() => setSort((s) => (s.key === c.key ? { key: c.key, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { key: c.key, dir: 'asc' }))}
                  onResize={(w) => resize(c.key, w)}
                />
              ))}
              <div className="flex-1" />
              <Cell width={36} className="sticky right-0 z-[2] justify-center bg-inherit">
                <button
                  type="button"
                  aria-label="Columns settings"
                  title="Columns settings"
                  onClick={() => setPanelOpen(true)}
                  className="flex size-7 items-center justify-center rounded-md hover:bg-background"
                >
                  <Settings className="size-4" />
                </button>
              </Cell>
            </div>
          </div>

          {shown.map((d) => {
            const open = expanded.has(d.id)
            return (
              <div key={d.id} role="rowgroup" className="rounded-[12px] border border-border bg-card">
                {/* An opened document keeps its row in view while its products scroll under it. The sticky wrapper is
                    page-coloured and square, so the tray scrolling underneath never shows through the row's rounded corners;
                    the row draws its own top and side border over the group's, so it still looks whole once the group scrolls away. */}
                <div className={cn(open && 'sticky top-10 z-10 -mx-px -mt-px bg-page')}>
                  <div
                    role="row"
                    aria-selected={selected.has(d.id)}
                    aria-current={active === d.id || undefined}
                    onClick={() => setActive(d.id)}
                    className={cn(
                      'group relative flex h-9 items-center transition-colors duration-150',
                      // A row ticked with its checkbox is painted accent as a whole; the last clicked (active) row gets a
                      // lighter tint and a bar on the left, as in the live product.
                      selected.has(d.id)
                        ? 'bg-accent hover:bg-accent-strong'
                        : active === d.id
                          ? 'bg-[color-mix(in_srgb,var(--color-accent)_60%,var(--color-card))]'
                          : 'bg-card hover:bg-page',
                      open
                        ? 'rounded-t-[12px] border border-b-0 border-border shadow-[0_1px_0_var(--color-border)]'
                        : 'rounded-[11px]',
                    )}
                  >
                    {/* Sticky cells take the row's colour (hover, selection, activity) so pinned columns never look cut out. */}
                    <Cell width={36} className={cn('sticky left-0 z-[2] justify-center bg-inherit', open ? 'rounded-tl-[11px]' : 'rounded-l-[11px]')}>
                      {/* The active row's bar lives in the sticky cell, so it stays in view when the list scrolls sideways. */}
                      {active === d.id && <span aria-hidden className="absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary" />}
                      <RowCheck label={`Select ${d.invoice.number}`} checked={selected.has(d.id)} onChange={() => setSelected((s) => toggle(s, d.id))} />
                    </Cell>
                    <Cell width={36} className="sticky left-9 z-[2] justify-center bg-inherit">
                      <button
                        type="button"
                        aria-expanded={open}
                        aria-label={`${open ? 'Hide' : 'Show'} products of ${d.invoice.number}`}
                        onClick={() => setExpanded((s) => toggle(s, d.id))}
                        className="flex size-6 items-center justify-center rounded-md hover:bg-muted"
                      >
                        <ChevronDown className={cn('size-4 transition-transform duration-200 ease-snappy', open && 'rotate-180')} />
                      </button>
                    </Cell>
                    {columns.map(({ column: c, width, stickLeft, lastPinned }) => (
                      <Cell
                        key={c.key}
                        width={width}
                        role="cell"
                        style={stickLeft !== undefined ? { left: stickLeft } : undefined}
                        className={cn(
                          c.align === 'right' && 'justify-end pr-3',
                          stickLeft !== undefined && 'sticky z-[2] bg-inherit',
                          lastPinned && 'border-r border-border',
                        )}
                      >
                        {c.render(d)}
                      </Cell>
                    ))}
                    <div className="flex-1" />
                    <RowActions doc={d} onPrint={onPrint} className="hidden pr-2 @min-[1640px]:flex" />
                    {/* Stays in view when the list scrolls sideways on narrow screens. */}
                    <Cell
                      width={36}
                      className={cn('sticky right-0 z-[2] justify-center bg-inherit @min-[1640px]:hidden', open ? 'rounded-tr-[11px]' : 'rounded-r-[11px]')}
                    >
                      <RowMenu doc={d} onPrint={onPrint} />
                    </Cell>
                  </div>
                </div>
                {open && <DocumentLines doc={d} />}
              </div>
            )
          })}

          {shown.length === 0 && (
            <p className="rounded-[12px] border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
              No documents match the filters.
            </p>
          )}
        </div>
      </div>

      <ColumnsPanel
        open={panelOpen}
        columns={COLUMNS.map((c) => ({ key: c.key, label: c.label, sortable: !!c.sortValue, locked: c.locked }))}
        prefs={prefs}
        onSave={(next) => {
          setPrefs(next)
          // A new default sorting applies right away.
          setSort(next.sort)
          setPanelOpen(false)
        }}
        onClose={() => setPanelOpen(false)}
      />
    </div>
  )
}

function Cell({
  width,
  className,
  children,
  role,
  style,
}: {
  width: number
  className?: string
  children?: ReactNode
  role?: 'cell' | 'columnheader'
  style?: CSSProperties
}) {
  return (
    <span role={role} style={{ ...style, width }} className={cn('flex h-full min-w-0 shrink-0 items-center overflow-hidden px-1 text-sm whitespace-nowrap', className)}>
      {children}
    </span>
  )
}

/**
 * Column header as in the live product: the label, a separate sort button and a resize handle on the right edge
 * (drag to resize, double-click to go back to the default width).
 */
function HeaderCell({
  column,
  width,
  stickLeft,
  lastPinned,
  sort,
  onSort,
  onResize,
}: {
  column: Column
  width: number
  stickLeft?: number
  lastPinned?: boolean
  /** Direction when the list is sorted by this column. */
  sort?: SortDir
  onSort: () => void
  /** New width, or null for the default one. */
  onResize: (width: number | null) => void
}) {
  const drag = useRef<{ x: number; width: number } | null>(null)
  const minWidth = column.sortValue ? MIN_SORTABLE_WIDTH : MIN_WIDTH
  const onPointerMove = (e: PointerEvent) => {
    if (drag.current) onResize(Math.max(minWidth, Math.round(drag.current.width + e.clientX - drag.current.x)))
  }
  const SortIcon = sort === 'desc' ? ArrowDown : ArrowUp
  return (
    <span
      role="columnheader"
      aria-sort={sort === 'asc' ? 'ascending' : sort === 'desc' ? 'descending' : undefined}
      style={{ width, left: stickLeft }}
      className={cn(
        'relative flex h-full shrink-0 items-center border-r border-border text-sm whitespace-nowrap',
        stickLeft !== undefined && 'sticky z-[2] bg-inherit',
        lastPinned && 'shadow-[1px_0_0_var(--color-border)]',
      )}
    >
      <span title={column.label} className={cn('min-w-0 flex-1 truncate px-1', column.align === 'right' && 'pr-3 text-right')}>
        {column.label}
      </span>
      {column.sortValue && (
        <button
          type="button"
          aria-label={sort ? `Sorted ${sort === 'asc' ? 'ascending' : 'descending'} by ${column.label}, reverse` : `Sort by ${column.label}`}
          title={sort ? 'Reverse sorting' : 'Sort by this column'}
          onClick={onSort}
          className={cn(
            'grid h-full w-8 shrink-0 place-items-center border-l border-border outline-none hover:bg-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
            sort ? 'text-primary' : 'text-muted-foreground',
          )}
        >
          <SortIcon className="size-4" />
        </button>
      )}
      <span
        role="separator"
        aria-orientation="vertical"
        aria-label={`Resize ${column.label}. Double-click to reset`}
        title="Drag to resize, double-click to reset"
        onPointerDown={(e) => {
          e.preventDefault()
          e.currentTarget.setPointerCapture(e.pointerId)
          drag.current = { x: e.clientX, width }
        }}
        onPointerMove={onPointerMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
        onDoubleClick={() => onResize(null)}
        className="absolute inset-y-0 -right-px z-10 w-1.5 cursor-col-resize touch-none after:absolute after:inset-y-1 after:right-0 after:w-0.5 after:rounded-full after:bg-primary after:opacity-0 hover:after:opacity-100"
      />
    </span>
  )
}

function Divider() {
  return <span aria-hidden className="mx-1 h-6 w-px bg-border" />
}

function ToolIcon({
  label,
  children,
  onClick,
  disabled,
  destructive,
}: {
  label: string
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  destructive?: boolean
}) {
  const wired = Boolean(onClick) || disabled !== undefined
  return (
    <button
      type="button"
      aria-label={label}
      title={wired ? label : `${label} · ${NOT_IN_PROTOTYPE}`}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        'flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-border [&_svg]:size-4',
        destructive ? 'text-destructive' : 'text-foreground',
        onClick ? 'transition-[background-color,transform] duration-150 ease-snappy hover:bg-muted active:scale-[0.97]' : 'cursor-default',
        'disabled:opacity-40',
      )}
    >
      {children}
    </button>
  )
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  all,
  options,
}: {
  label: string
  value: T | ''
  onChange: (value: T | '') => void
  all: string
  options: readonly T[]
}) {
  return (
    <label className="relative flex h-9 items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T | '')}
        className="h-9 w-[148px] appearance-none truncate rounded-[var(--radius-control)] border border-input bg-muted/30 pr-8 pl-3 text-sm text-foreground outline-none focus:border-ring"
      >
        <option value="">{all}</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" />
    </label>
  )
}

function RowCheck({ label, checked, onChange }: { label: string; checked: boolean | 'indeterminate'; onChange: () => void }) {
  return (
    <CheckboxPrimitive.Root
      aria-label={label}
      checked={checked}
      onCheckedChange={onChange}
      className="flex size-4 items-center justify-center rounded-[4px] border border-muted-foreground/40 bg-background data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground"
    >
      <CheckboxPrimitive.Indicator>
        {checked === 'indeterminate' ? <Minus className="size-3" /> : <Check className="size-3" />}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}

/** The same actions as the ⋮ menu, as icon buttons in the row. */
function RowActions({ doc, onPrint, className }: { doc: SalesDocument; onPrint: (doc: SalesDocument) => void; className?: string }) {
  const action = (label: string, icon: ReactNode, onClick?: () => void, destructive?: boolean) => (
    <button
      type="button"
      aria-label={`${label} ${doc.invoice.number}`}
      title={onClick ? label : `${label} · ${NOT_IN_PROTOTYPE}`}
      onClick={onClick}
      className={cn(
        'flex size-7 items-center justify-center rounded-lg [&_svg]:size-4',
        destructive ? 'text-destructive' : 'text-muted-foreground',
        onClick ? 'transition-[background-color,color,transform] duration-150 ease-snappy hover:bg-muted hover:text-foreground active:scale-[0.97]' : 'cursor-default',
      )}
    >
      {icon}
    </button>
  )
  return (
    <div className={cn('items-center gap-0.5', className)}>
      {action('Edit', <SquarePen />)}
      {action('Copy', <Copy />)}
      {action('Export to Excel', <Download />)}
      {action('Print', <Printer />, () => onPrint(doc))}
      {action('Move to bin', <Trash2 />, undefined, true)}
    </div>
  )
}

const MENU_WIDTH = 176

function RowMenu({ doc, onPrint }: { doc: SalesDocument; onPrint: (doc: SalesDocument) => void }) {
  const [open, setOpen] = useState(false)
  // The menu is fixed to the viewport: row cards clip their content.
  const [at, setAt] = useState({ top: 0, left: 0 })
  const presence = usePresence(open)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)

  const item = (label: string, action?: () => void, destructive?: boolean) => (
    <button
      type="button"
      role="menuitem"
      aria-disabled={!action}
      title={action ? undefined : NOT_IN_PROTOTYPE}
      onClick={() => {
        if (!action) return
        setOpen(false)
        action()
      }}
      className={cn(
        'flex h-8 w-full items-center rounded-lg px-2.5 text-left text-sm',
        action ? 'hover:bg-muted' : 'cursor-default',
        destructive ? 'text-destructive' : !action && 'text-muted-foreground',
      )}
    >
      {label}
    </button>
  )

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${doc.invoice.number}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setAt({ top: r.bottom + 4, left: r.right - MENU_WIDTH })
          setOpen((v) => !v)
        }}
        className="flex size-6 items-center justify-center rounded-md hover:bg-muted"
      >
        <MoreVertical className="size-4" />
      </button>
      {presence.mounted && (
        <div
          role="menu"
          data-state={presence.state}
          style={{ top: at.top, left: at.left, width: MENU_WIDTH }}
          className="pop fixed z-40 origin-top-right rounded-xl border border-border bg-popover p-1 shadow-lg"
        >
          {item('Edit')}
          {item('Copy')}
          {item('Export to Excel')}
          {item('Print', () => onPrint(doc))}
          <div className="my-1 h-px bg-border" />
          {item('Move to bin', undefined, true)}
        </div>
      )}
    </div>
  )
}

/** Products of the document, shown under its row (the row's chevron). */
type LinesTab = 'all' | 'products' | 'services'

function DocumentLines({ doc }: { doc: SalesDocument }) {
  const { lines, services, pricesIncludeVat } = doc.invoice
  // Products and services switch with tabs, as in the document editor. "All" opens first: every position at once.
  const [tab, setTab] = useState<LinesTab>('all')
  // Rows as in the live product: products first, services below them; numbering runs on in "All".
  const productRows = lines.map((l): PositionRow => {
    const a = calcLine(l, pricesIncludeVat)
    return { ...l, kind: 'product', vatAmount: a.vatAmount, amount: a.amount }
  })
  const serviceRows = services.map((sv): PositionRow => ({ ...sv, kind: 'service', title: sv.name }))
  const rows = tab === 'products' ? productRows : tab === 'services' ? serviceRows : [...productRows, ...serviceRows]
  // Products sit in a grey "tray" under the document row: where the tray ends, the document ends,
  // so several opened documents in a row still read as separate. On weak light-theme monitors the
  // grey may merge with white, so the tray also carries shape cues that don't depend on colour:
  // the table is indented under the document number and a line runs down from the row's chevron.
  return (
    <div className="relative rounded-b-[11px] border-t border-border bg-muted py-2 pr-2 pl-[76px]">
      <span aria-hidden className="absolute top-0 bottom-2 left-[53px] w-0.5 rounded-full bg-border-strong" />
      {/* The list may be wider than the screen and scroll sideways; the card takes the visible width of the list
          (minus the group's borders and the tray's paddings) and stays put while the document columns scroll,
          so its table is always whole and never widens the list. */}
      <div className="sticky left-[76px] w-[calc(var(--list-width,100cqw)-86px)] overflow-hidden rounded-[8px] border border-border bg-card">
        {/* Tabs sit on the white card, not on the grey tray, so they don't blend into it. */}
        <div className="border-b border-border p-2">
          <TrayTabs
            value={tab}
            onChange={setTab}
            options={[
              { value: 'all', label: 'All', count: lines.length + services.length },
              { value: 'products', label: 'Products', count: lines.length },
              { value: 'services', label: 'Services', count: services.length },
            ]}
          />
        </div>
        {tab !== 'services' || services.length ? (
          <PositionsTable columns={tab === 'services' ? SERVICE_COLUMNS : POSITION_COLUMNS} rows={rows} />
        ) : (
          <p className="px-3 py-2 text-sm text-muted-foreground">No services in this document</p>
        )}
      </div>
    </div>
  )
}

/** A product or a service of an opened document, reduced to the columns of the live product's tables. */
interface PositionRow {
  id: string
  kind: 'product' | 'service'
  systemId: string
  article: string
  lotNumber?: string
  auctionNumber?: string
  title: string
  quantity: number
  price: number
  discountPercent?: number
  vatRate: number
  vatAmount: number
  amount: number
}

interface PositionColumn {
  key: string
  label: string
  /** Tailwind width class; the column without one takes the rest. */
  width?: string
  align?: 'right'
  render: (r: PositionRow) => ReactNode
}

/** A cell that a service doesn't have (lot, auction, discount): a dash in "All". */
const NONE = <span className="text-muted-foreground">—</span>

const COL = {
  systemId: {
    key: 'systemId',
    label: 'System ID',
    width: 'w-28',
    // Opens the product or service card in the live product; not in the prototype.
    render: (r) => (
      <span title={NOT_IN_PROTOTYPE} className="cursor-pointer text-primary underline-offset-2 hover:underline">
        {r.systemId}
      </span>
    ),
  },
  article: { key: 'article', label: 'Article', width: 'w-24', render: (r) => r.article },
  lot: { key: 'lot', label: 'Lot №', width: 'w-20', render: (r) => (r.kind === 'service' ? NONE : r.lotNumber) },
  auction: { key: 'auction', label: 'Auction №', width: 'w-24', render: (r) => (r.kind === 'service' ? NONE : r.auctionNumber) },
  qty: { key: 'qty', label: 'Qty', width: 'w-16', align: 'right', render: (r) => formatQuantity(r.quantity) },
  price: { key: 'price', label: 'Price', width: 'w-28', align: 'right', render: (r) => formatMoney(r.price) },
  discount: {
    key: 'discount',
    label: 'Discount',
    width: 'w-20',
    align: 'right',
    render: (r) => (r.kind === 'service' ? NONE : r.discountPercent ? formatPercent(r.discountPercent) : ''),
  },
  vat: { key: 'vat', label: 'VAT %', width: 'w-16', align: 'right', render: (r) => formatPercent(r.vatRate) },
  vatAmount: { key: 'vatAmount', label: 'VAT amount', width: 'w-28', align: 'right', render: (r) => formatMoney(r.vatAmount) },
  amount: { key: 'amount', label: 'Amount', width: 'w-28', align: 'right', render: (r) => formatMoney(r.amount) },
} satisfies Record<string, PositionColumn>

const titleColumn = (label: string): PositionColumn => ({ key: 'title', label, render: (r) => r.title })

/** Columns of the products table of the live product; "All" uses them too, a service's name goes into Title. */
const POSITION_COLUMNS: PositionColumn[] = [
  COL.systemId,
  COL.article,
  COL.lot,
  COL.auction,
  titleColumn('Title'),
  COL.qty,
  COL.price,
  COL.discount,
  COL.vat,
  COL.vatAmount,
  COL.amount,
]

/** Columns of the services table of the live product. */
const SERVICE_COLUMNS: PositionColumn[] = [COL.systemId, COL.article, titleColumn('Service'), COL.qty, COL.price, COL.vat, COL.vatAmount, COL.amount]

function PositionsTable({ columns, rows }: { columns: PositionColumn[]; rows: PositionRow[] }) {
  return (
    <table className="w-full table-fixed text-sm">
      <colgroup>
        <col className="w-12" />
        {columns.map((c) => (
          <col key={c.key} className={c.width} />
        ))}
      </colgroup>
      <thead className="text-muted-foreground">
        <tr className="h-9">
          <th className="px-3 text-left font-normal">№</th>
          {columns.map((c) => (
            <th key={c.key} className={cn('truncate px-3 font-normal', c.align === 'right' ? 'text-right' : 'text-left')}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={r.id} className="h-9 border-t border-border">
            <td className="px-3 text-muted-foreground">{i + 1}</td>
            {columns.map((c) => (
              <td
                key={c.key}
                title={c.key === 'title' ? r.title : undefined}
                className={cn('truncate px-3', c.align === 'right' && 'text-right whitespace-nowrap')}
              >
                {c.render(r)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

/** Tabs with counters, like the "Products 3 · Services 1" tabs of the document editor. */
function TrayTabs({
  value,
  onChange,
  options,
}: {
  value: LinesTab
  onChange: (v: LinesTab) => void
  options: { value: LinesTab; label: string; count: number }[]
}) {
  return (
    <div role="tablist" aria-label="Document lines" className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-control)] bg-muted p-1">
      {options.map((o) => {
        const active = o.value === value
        // An empty tab can't be opened: nothing to show there.
        const empty = o.count === 0
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={empty}
            title={empty ? `No ${o.label.toLowerCase()} in this document` : undefined}
            onClick={() => onChange(o.value)}
            className={cn(
              'flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-sm transition-colors duration-150',
              active ? 'bg-background font-medium text-foreground shadow-sm' : 'text-muted-foreground',
              empty ? 'cursor-not-allowed opacity-50' : !active && 'hover:text-foreground',
            )}
          >
            {o.label}
            <span className="text-muted-foreground">{o.count}</span>
          </button>
        )
      })}
    </div>
  )
}
