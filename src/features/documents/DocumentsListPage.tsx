import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import {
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
  SquarePen,
  Trash2,
} from "lucide-react";
import { useCallback, useMemo, useRef, useState, type ReactNode } from "react";
import { calcLine, calcTotals } from "@/domain/calc";
import {
  formatDate,
  formatMoney,
  formatPercent,
  formatQuantity,
  formatShortDate,
} from "@/domain/format";
import type {
  DocumentStatus,
  PaymentStatus,
  SalesDocument,
} from "@/domain/sampleDocuments";
import { cn } from "@/lib/cn";
import { useDismiss } from "@/lib/useDismiss";
import { usePresence } from "@/lib/usePresence";

/**
 * Sales invoices list, laid out as in the live product (Sales → Sales invoice):
 * toolbar card, a header row and one card per document. Print is wired —
 * from the row menu or from the toolbar for the selected document; the other actions are shown for context.
 */

interface DocumentsListPageProps {
  documents: SalesDocument[];
  onPrint: (doc: SalesDocument) => void;
}

const NOT_IN_PROTOTYPE = "Not part of the prototype";

const STATUS_STYLE: Record<DocumentStatus, string> = {
  Draft: "bg-muted text-muted-foreground",
  Reserved: "bg-warning-subtle text-warning",
  Shipped: "bg-accent text-accent-foreground",
  Done: "bg-success-soft text-success",
};

const PAYMENT_STYLE: Record<PaymentStatus, string> = {
  "Not paid": "text-destructive",
  "Partially paid": "text-payment-partial",
  Paid: "text-success",
};

interface Column {
  key: string;
  label: string;
  width: number;
  sortable?: boolean;
  align?: "right";
  render: (d: SalesDocument) => ReactNode;
}

const COLUMNS: Column[] = [
  {
    key: "number",
    label: "№",
    width: 104,
    sortable: true,
    render: (d) => d.invoice.number,
  },
  {
    key: "date",
    label: "Date",
    width: 96,
    sortable: true,
    render: (d) => formatDate(d.invoice.date),
  },
  {
    key: "status",
    label: "Status",
    width: 116,
    sortable: true,
    render: (d) => (
      <span
        title={NOT_IN_PROTOTYPE}
        className={cn(
          "inline-flex h-5 items-center gap-0.5 rounded-full pr-1.5 pl-2 text-xs",
          STATUS_STYLE[d.status],
        )}
      >
        {d.status}
        <ChevronDown className="size-3" />
      </span>
    ),
  },
  { key: "type", label: "Type", width: 64, render: (d) => d.type },
  {
    key: "counterparty",
    label: "Counterparty",
    width: 160,
    sortable: true,
    render: (d) => d.invoice.customer.name,
  },
  {
    key: "warehouse",
    label: "Warehouse",
    width: 120,
    render: (d) => d.invoice.warehouse.name,
  },
  {
    key: "units",
    label: "Qty (pcs)",
    width: 88,
    sortable: true,
    align: "right",
    // Total pieces in the document, so its size is clear without opening it.
    render: (d) =>
      formatQuantity(d.invoice.lines.reduce((sum, l) => sum + l.quantity, 0)),
  },
  {
    key: "amount",
    label: "Amount",
    width: 112,
    sortable: true,
    align: "right",
    render: (d) => formatMoney(calcTotals(d.invoice).grandTotal),
  },
  {
    key: "currency",
    label: "Curr.",
    width: 48,
    render: (d) => d.invoice.currency,
  },
  {
    key: "payment",
    label: "Payment",
    width: 120,
    render: (d) => (
      <span
        className={cn(
          "flex items-center gap-1.5 text-xs font-medium",
          PAYMENT_STYLE[d.payment],
        )}
      >
        <span className="size-1.5 rounded-full bg-current" />
        {d.payment}
      </span>
    ),
  },
  { key: "comment", label: "Comment", width: 140, render: (d) => d.comment },
  {
    key: "modified",
    label: "Modified",
    width: 168,
    sortable: true,
    render: (d) => {
      const [date = "", time = ""] = d.modified.split(" ");
      return `${formatShortDate(date)} ${time}`;
    },
  },
  {
    key: "responsible",
    label: "Responsible",
    width: 120,
    render: (d) => d.responsible,
  },
];

const STATUSES: DocumentStatus[] = ["Draft", "Reserved", "Shipped", "Done"];
const PAYMENTS: PaymentStatus[] = ["Not paid", "Partially paid", "Paid"];

export function DocumentsListPage({
  documents,
  onPrint,
}: DocumentsListPageProps) {
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<DocumentStatus | "">("");
  const [payment, setPayment] = useState<PaymentStatus | "">("");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents.filter(
      (d) =>
        (!status || d.status === status) &&
        (!payment || d.payment === payment) &&
        (!q ||
          [
            d.invoice.number,
            d.invoice.customer.name,
            d.comment,
            d.responsible,
          ].some((v) => v.toLowerCase().includes(q))),
    );
  }, [documents, query, status, payment]);

  const toggle = (set: Set<string>, id: string) => {
    const next = new Set(set);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  };

  const selectedShown = shown.filter((d) => selected.has(d.id));
  const allChecked = shown.length > 0 && selectedShown.length === shown.length;
  const printTarget = selectedShown.length === 1 ? selectedShown[0] : undefined;
  const allOpen = shown.length > 0 && shown.every((d) => expanded.has(d.id));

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
        <FilterSelect
          label="Status"
          value={status}
          onChange={setStatus}
          all="All statuses"
          options={STATUSES}
        />
        <FilterSelect
          label="Payment"
          value={payment}
          onChange={setPayment}
          all="All payments"
          options={PAYMENTS}
        />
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
          label={
            printTarget
              ? `Print selected: ${printTarget.invoice.number}`
              : "Print — select one document"
          }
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
      <div className="@container min-h-0 flex-1 overflow-auto pb-1">
        <div
          role="table"
          aria-label="Sales invoices"
          className="flex min-w-max flex-col gap-1"
        >
          <div
            role="row"
            className="sticky top-0 z-20 flex h-9 items-center overflow-hidden rounded-[12px] border border-border bg-muted text-muted-foreground"
          >
            <Cell width={36} className="justify-center">
              <RowCheck
                label="Select all documents"
                checked={
                  allChecked
                    ? true
                    : selectedShown.length > 0
                      ? "indeterminate"
                      : false
                }
                onChange={() =>
                  setSelected(
                    allChecked ? new Set() : new Set(shown.map((d) => d.id)),
                  )
                }
              />
            </Cell>
            <Cell width={36} className="justify-center">
              <button
                type="button"
                aria-expanded={allOpen}
                aria-label={
                  allOpen
                    ? "Hide products of all documents"
                    : "Show products of all documents"
                }
                title={allOpen ? "Collapse all" : "Expand all"}
                onClick={() =>
                  setExpanded(
                    allOpen ? new Set() : new Set(shown.map((d) => d.id)),
                  )
                }
                disabled={shown.length === 0}
                className="flex size-6 items-center justify-center rounded-md hover:bg-background disabled:opacity-50"
              >
                <ChevronDown
                  className={cn(
                    "size-4 transition-transform duration-200 ease-snappy",
                    allOpen && "rotate-180",
                  )}
                />
              </button>
            </Cell>
            {COLUMNS.map((c) => (
              <Cell
                key={c.key}
                width={c.width}
                role="columnheader"
                className={cn(
                  "border-r border-border pr-0",
                  c.align === "right" && "justify-end",
                )}
              >
                <span
                  className={cn(
                    "min-w-0 truncate",
                    c.align === "right" && "order-2 pr-2",
                  )}
                >
                  {c.label}
                </span>
                {c.sortable && (
                  <ArrowUp
                    className={cn(
                      "size-3.5 shrink-0 opacity-70",
                      c.align === "right"
                        ? "order-1 mr-auto ml-1"
                        : "mr-2 ml-auto",
                    )}
                  />
                )}
              </Cell>
            ))}
            <div className="flex-1" />
            <Cell width={36} />
          </div>

          {shown.map((d) => {
            const open = expanded.has(d.id);
            return (
              <div
                key={d.id}
                role="rowgroup"
                className="rounded-[12px] border border-border bg-card"
              >
                <div
                  role="row"
                  className={cn(
                    "group flex h-9 items-center bg-card transition-colors duration-150 hover:bg-page",
                    // An opened document keeps its row in view while its products scroll under it.
                    open
                      ? "sticky top-10 z-10 rounded-t-[11px] shadow-[0_1px_0_var(--color-border)]"
                      : "rounded-[11px]",
                  )}
                >
                  <Cell width={36} className="justify-center">
                    <RowCheck
                      label={`Select ${d.invoice.number}`}
                      checked={selected.has(d.id)}
                      onChange={() => setSelected((s) => toggle(s, d.id))}
                    />
                  </Cell>
                  <Cell width={36} className="justify-center">
                    <button
                      type="button"
                      aria-expanded={open}
                      aria-label={`${open ? "Hide" : "Show"} products of ${d.invoice.number}`}
                      onClick={() => setExpanded((s) => toggle(s, d.id))}
                      className="flex size-6 items-center justify-center rounded-md hover:bg-muted"
                    >
                      <ChevronDown
                        className={cn(
                          "size-4 transition-transform duration-200 ease-snappy",
                          open && "rotate-180",
                        )}
                      />
                    </button>
                  </Cell>
                  {COLUMNS.map((c) => (
                    <Cell
                      key={c.key}
                      width={c.width}
                      role="cell"
                      className={cn(c.align === "right" && "justify-end pr-3")}
                    >
                      {c.render(d)}
                    </Cell>
                  ))}
                  <div className="flex-1" />
                  <RowActions
                    doc={d}
                    onPrint={onPrint}
                    className="hidden pr-2 @min-[1640px]:flex"
                  />
                  {/* Stays in view when the list scrolls sideways on narrow screens. */}
                  <Cell
                    width={36}
                    className="sticky right-0 justify-center rounded-r-[11px] bg-card transition-colors duration-150 group-hover:bg-page @min-[1640px]:hidden"
                  >
                    <RowMenu doc={d} onPrint={onPrint} />
                  </Cell>
                </div>
                {open && <DocumentLines doc={d} />}
              </div>
            );
          })}

          {shown.length === 0 && (
            <p className="rounded-[12px] border border-border bg-card px-4 py-6 text-center text-sm text-muted-foreground">
              No documents match the filters.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

function Cell({
  width,
  className,
  children,
  role,
}: {
  width: number;
  className?: string;
  children?: ReactNode;
  role?: "cell" | "columnheader";
}) {
  return (
    <span
      role={role}
      style={{ width }}
      className={cn(
        "flex h-full min-w-0 shrink-0 items-center overflow-hidden px-1 text-sm whitespace-nowrap",
        className,
      )}
    >
      {children}
    </span>
  );
}

function Divider() {
  return <span aria-hidden className="mx-1 h-6 w-px bg-border" />;
}

function ToolIcon({
  label,
  children,
  onClick,
  disabled,
  destructive,
}: {
  label: string;
  children: ReactNode;
  onClick?: () => void;
  disabled?: boolean;
  destructive?: boolean;
}) {
  const wired = Boolean(onClick) || disabled !== undefined;
  return (
    <button
      type="button"
      aria-label={label}
      title={wired ? label : `${label} · ${NOT_IN_PROTOTYPE}`}
      onClick={onClick}
      disabled={disabled}
      className={cn(
        "flex size-9 items-center justify-center rounded-[var(--radius-control)] border border-border [&_svg]:size-4",
        destructive ? "text-destructive" : "text-foreground",
        onClick
          ? "transition-[background-color,transform] duration-150 ease-snappy hover:bg-muted active:scale-[0.97]"
          : "cursor-default",
        "disabled:opacity-40",
      )}
    >
      {children}
    </button>
  );
}

function FilterSelect<T extends string>({
  label,
  value,
  onChange,
  all,
  options,
}: {
  label: string;
  value: T | "";
  onChange: (value: T | "") => void;
  all: string;
  options: readonly T[];
}) {
  return (
    <label className="relative flex h-9 items-center">
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T | "")}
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
  );
}

function RowCheck({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean | "indeterminate";
  onChange: () => void;
}) {
  return (
    <CheckboxPrimitive.Root
      aria-label={label}
      checked={checked}
      onCheckedChange={onChange}
      className="flex size-4 items-center justify-center rounded-[4px] border border-muted-foreground/40 bg-background data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground"
    >
      <CheckboxPrimitive.Indicator>
        {checked === "indeterminate" ? (
          <Minus className="size-3" />
        ) : (
          <Check className="size-3" />
        )}
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  );
}

/** The same actions as the ⋮ menu, as icon buttons in the row. */
function RowActions({
  doc,
  onPrint,
  className,
}: {
  doc: SalesDocument;
  onPrint: (doc: SalesDocument) => void;
  className?: string;
}) {
  const action = (
    label: string,
    icon: ReactNode,
    onClick?: () => void,
    destructive?: boolean,
  ) => (
    <button
      type="button"
      aria-label={`${label} ${doc.invoice.number}`}
      title={onClick ? label : `${label} · ${NOT_IN_PROTOTYPE}`}
      onClick={onClick}
      className={cn(
        "flex size-7 items-center justify-center rounded-lg [&_svg]:size-4",
        destructive ? "text-destructive" : "text-muted-foreground",
        onClick
          ? "transition-[background-color,color,transform] duration-150 ease-snappy hover:bg-muted hover:text-foreground active:scale-[0.97]"
          : "cursor-default",
      )}
    >
      {icon}
    </button>
  );
  return (
    <div className={cn("items-center gap-0.5", className)}>
      {action("Edit", <SquarePen />)}
      {action("Copy", <Copy />)}
      {action("Export to Excel", <Download />)}
      {action("Print", <Printer />, () => onPrint(doc))}
      {action("Move to bin", <Trash2 />, undefined, true)}
    </div>
  );
}

const MENU_WIDTH = 176;

function RowMenu({
  doc,
  onPrint,
}: {
  doc: SalesDocument;
  onPrint: (doc: SalesDocument) => void;
}) {
  const [open, setOpen] = useState(false);
  // The menu is fixed to the viewport: row cards clip their content.
  const [at, setAt] = useState({ top: 0, left: 0 });
  const presence = usePresence(open);
  const ref = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(ref, open, close);

  const item = (label: string, action?: () => void, destructive?: boolean) => (
    <button
      type="button"
      role="menuitem"
      aria-disabled={!action}
      title={action ? undefined : NOT_IN_PROTOTYPE}
      onClick={() => {
        if (!action) return;
        setOpen(false);
        action();
      }}
      className={cn(
        "flex h-8 w-full items-center rounded-lg px-2.5 text-left text-sm",
        action ? "hover:bg-muted" : "cursor-default",
        destructive ? "text-destructive" : !action && "text-muted-foreground",
      )}
    >
      {label}
    </button>
  );

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        aria-label={`Actions for ${doc.invoice.number}`}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect();
          setAt({ top: r.bottom + 4, left: r.right - MENU_WIDTH });
          setOpen((v) => !v);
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
          {item("Edit")}
          {item("Copy")}
          {item("Export to Excel")}
          {item("Print", () => onPrint(doc))}
          <div className="my-1 h-px bg-border" />
          {item("Move to bin", undefined, true)}
        </div>
      )}
    </div>
  );
}

/** Products of the document, shown under its row (the row's chevron). */
type LinesTab = "products" | "services";

function DocumentLines({ doc }: { doc: SalesDocument }) {
  const { lines, services, pricesIncludeVat } = doc.invoice;
  // Products and services switch with tabs, as in the document editor.
  const [tab, setTab] = useState<LinesTab>("products");
  // Products sit in a grey "tray" under the document row: where the tray ends, the document ends,
  // so several opened documents in a row still read as separate. On weak light-theme monitors the
  // grey may merge with white, so the tray also carries shape cues that don't depend on colour:
  // the table is indented under the document number and a line runs down from the row's chevron.
  return (
    <div className="relative rounded-b-[11px] border-t border-border bg-muted py-2 pr-2 pl-[76px]">
      <span
        aria-hidden
        className="absolute top-0 bottom-2 left-[53px] w-0.5 rounded-full bg-border-strong"
      />
      <div className="max-w-[1040px] overflow-hidden rounded-[8px] border border-border bg-card">
        {/* Tabs sit on the white card, not on the grey tray, so they don't blend into it. */}
        <div className="border-b border-border p-2">
          <TrayTabs
            value={tab}
            onChange={setTab}
            options={[
              { value: "products", label: "Products", count: lines.length },
              { value: "services", label: "Services", count: services.length },
            ]}
          />
        </div>
        {tab === "products" ? (
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-12" />
              <col className="w-32" />
              <col />
              <col className="w-20" />
              <col className="w-32" />
              <col className="w-20" />
              <col className="w-36" />
            </colgroup>
            <thead className="text-muted-foreground">
              <tr className="h-9">
                <th className="px-3 text-left font-normal">№</th>
                <th className="px-3 text-left font-normal">Article</th>
                <th className="px-3 text-left font-normal">Title</th>
                <th className="px-3 text-right font-normal">Qty</th>
                <th className="px-3 text-right font-normal">Price</th>
                <th className="px-3 text-right font-normal">VAT</th>
                <th className="px-3 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l, i) => (
                <tr key={l.id} className="h-9 border-t border-border">
                  <td className="px-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-3">{l.article}</td>
                  <td className="truncate px-3" title={l.title}>
                    {l.title}
                  </td>
                  <td className="px-3 text-right">
                    {formatQuantity(l.quantity)}
                  </td>
                  <td className="px-3 text-right whitespace-nowrap">
                    {formatMoney(l.price)}
                  </td>
                  <td className="px-3 text-right">
                    {formatPercent(l.vatRate)}
                  </td>
                  <td className="px-3 text-right whitespace-nowrap">
                    {formatMoney(calcLine(l, pricesIncludeVat).amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : services.length ? (
          <table className="w-full table-fixed text-sm">
            <colgroup>
              <col className="w-12" />
              <col />
              <col className="w-20" />
              <col className="w-32" />
              <col className="w-36" />
            </colgroup>
            <thead className="text-muted-foreground">
              <tr className="h-9">
                <th className="px-3 text-left font-normal">№</th>
                <th className="px-3 text-left font-normal">Service</th>
                <th className="px-3 text-right font-normal">VAT</th>
                <th className="px-3 text-right font-normal">VAT amount</th>
                <th className="px-3 text-right font-normal">Amount</th>
              </tr>
            </thead>
            <tbody>
              {services.map((sv, i) => (
                <tr key={sv.id} className="h-9 border-t border-border">
                  <td className="px-3 text-muted-foreground">{i + 1}</td>
                  <td className="truncate px-3" title={sv.name}>
                    {sv.name}
                  </td>
                  <td className="px-3 text-right">
                    {formatPercent(sv.vatRate)}
                  </td>
                  <td className="px-3 text-right whitespace-nowrap">
                    {formatMoney(sv.vatAmount)}
                  </td>
                  <td className="px-3 text-right whitespace-nowrap">
                    {formatMoney(sv.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="px-3 py-2 text-sm text-muted-foreground">
            No services in this document
          </p>
        )}
      </div>
    </div>
  );
}

/** Tabs with counters, like the "Products 3 · Services 1" tabs of the document editor. */
function TrayTabs({
  value,
  onChange,
  options,
}: {
  value: LinesTab;
  onChange: (v: LinesTab) => void;
  options: { value: LinesTab; label: string; count: number }[];
}) {
  return (
    <div
      role="tablist"
      aria-label="Document lines"
      className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-control)] bg-muted p-1"
    >
      {options.map((o) => {
        const active = o.value === value;
        // An empty tab can't be opened: nothing to show there.
        const empty = o.count === 0;
        return (
          <button
            key={o.value}
            type="button"
            role="tab"
            aria-selected={active}
            disabled={empty}
            title={
              empty ? `No ${o.label.toLowerCase()} in this document` : undefined
            }
            onClick={() => onChange(o.value)}
            className={cn(
              "flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-sm transition-colors duration-150",
              active
                ? "bg-background font-medium text-foreground shadow-sm"
                : "text-muted-foreground",
              empty
                ? "cursor-not-allowed opacity-50"
                : !active && "hover:text-foreground",
            )}
          >
            {o.label}
            <span className="text-muted-foreground">{o.count}</span>
          </button>
        );
      })}
    </div>
  );
}
