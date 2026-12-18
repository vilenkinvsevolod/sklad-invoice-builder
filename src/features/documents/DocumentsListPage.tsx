import { Printer } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { calcTotals } from '@/domain/calc'
import { formatDate, formatMoney } from '@/domain/format'
import type { DocumentStatus, PaymentStatus, SalesDocument } from '@/domain/sampleDocuments'
import { cn } from '@/lib/cn'

interface DocumentsListPageProps {
  documents: SalesDocument[]
  onPrint: (doc: SalesDocument) => void
}

const STATUS_STYLE: Record<DocumentStatus, string> = {
  Draft: 'bg-neutral-100 text-neutral-600',
  Reserved: 'bg-teal-50 text-teal-700',
  Shipped: 'bg-sky-50 text-sky-700',
  Done: 'bg-emerald-50 text-emerald-700',
}

const PAYMENT_DOT: Record<PaymentStatus, string> = {
  'Not paid': 'bg-red-600',
  'Partially paid': 'bg-orange-500',
  Paid: 'bg-emerald-600',
}

/** Sales invoices list — the starting point of the print scenario. */
export function DocumentsListPage({ documents, onPrint }: DocumentsListPageProps) {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-10 py-8">
      <div>
        <h1 className="text-2xl">Sales invoices</h1>
        <p className="mt-1 text-muted-foreground">Print opens the invoice with the default template; another one can be chosen there.</p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-muted text-left text-[13px] text-muted-foreground">
              <th scope="col" className="px-4 py-3 font-normal">№</th>
              <th scope="col" className="px-4 py-3 font-normal">Date</th>
              <th scope="col" className="px-4 py-3 font-normal">Status</th>
              <th scope="col" className="px-4 py-3 font-normal">Counterparty</th>
              <th scope="col" className="px-4 py-3 font-normal">Warehouse</th>
              <th scope="col" className="px-4 py-3 text-right font-normal">Items</th>
              <th scope="col" className="px-4 py-3 text-right font-normal">Amount</th>
              <th scope="col" className="px-4 py-3 font-normal">Curr.</th>
              <th scope="col" className="px-4 py-3 font-normal">Payment</th>
              <th scope="col" className="w-16 px-4 py-3 font-normal">
                <span className="sr-only">Print</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {documents.map((d) => (
              <tr key={d.id} className="group border-t border-border transition-colors duration-150 hover:bg-sky-50/40">
                <td className="px-4 py-2.5 font-medium text-primary">{d.invoice.number}</td>
                <td className="px-4 py-2.5">{formatDate(d.invoice.date)}</td>
                <td className="px-4 py-2.5">
                  <span className={cn('rounded-full px-2 py-0.5 text-xs font-medium', STATUS_STYLE[d.status])}>{d.status}</span>
                </td>
                <td className="px-4 py-2.5">{d.invoice.customer.name}</td>
                <td className="px-4 py-2.5">{d.invoice.warehouse.name}</td>
                <td className="px-4 py-2.5 text-right">{d.invoice.lines.length}</td>
                <td className="px-4 py-2.5 text-right whitespace-nowrap">{formatMoney(calcTotals(d.invoice).grandTotal)}</td>
                <td className="px-4 py-2.5">{d.invoice.currency}</td>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-1.5 text-[13px]">
                    <span className={cn('size-1.5 rounded-full', PAYMENT_DOT[d.payment])} />
                    {d.payment}
                  </span>
                </td>
                <td className="px-4 py-1.5 text-right">
                  <Button size="icon" variant="ghost" title="Print" aria-label={`Print ${d.invoice.number}`} onClick={() => onPrint(d)}>
                    <Printer />
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
