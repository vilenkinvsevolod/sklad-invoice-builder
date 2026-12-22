import { Printer, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Button } from '@/components/ui/Button'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { calcTotals } from '@/domain/calc'
import { formatMoney } from '@/domain/format'
import type { SalesDocument } from '@/domain/sampleDocuments'
import type { InvoiceTemplate } from '@/domain/template'
import { usePresence } from '@/lib/usePresence'
import { PagesCanvas, ZOOM_OPTIONS, type Zoom } from '../preview/PagesCanvas'
import { TemplateSelect } from './TemplateSelect'

interface PrintDialogProps {
  /** The document to print; null closes the dialog. */
  document: SalesDocument | null
  templates: InvoiceTemplate[]
  onClose: () => void
  onMakeDefault: (id: string) => void
  onEditTemplate: (id: string) => void
  onCreateTemplate: () => void
  onManageTemplates: () => void
}

/**
 * Print preview over the documents list: almost full screen, blurred background.
 * The chosen template applies to this print only; "Make default" changes what opens next time.
 */
export function PrintDialog({
  document: doc,
  templates,
  onClose,
  onMakeDefault,
  onEditTemplate,
  onCreateTemplate,
  onManageTemplates,
}: PrintDialogProps) {
  const open = doc !== null
  const presence = usePresence(open, 200)
  // Keep showing the last document while the dialog animates out.
  const lastDoc = useRef<SalesDocument | null>(doc)
  if (doc) lastDoc.current = doc
  const shown = doc ?? lastDoc.current

  const defaultId = templates.find((t) => t.isDefault)?.id ?? templates[0]?.id ?? ''
  const [templateId, setTemplateId] = useState(defaultId)
  const [zoom, setZoom] = useState<Zoom>('fit')
  const closeRef = useRef<HTMLButtonElement>(null)

  // Every opening starts from the default template (later default changes don't switch an open preview).
  useEffect(() => {
    if (open) setTemplateId(defaultId)
  }, [open, doc?.id])

  useEffect(() => {
    if (!open) return
    const previous = window.document.body.style.overflow
    window.document.body.style.overflow = 'hidden'
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => {
      window.document.body.style.overflow = previous
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  if (!presence.mounted || !shown) return null
  const template = templates.find((t) => t.id === templateId) ?? templates[0]
  if (!template) return null
  const total = calcTotals(shown.invoice).grandTotal

  return createPortal(
    <div className="print-modal fixed inset-0 z-50">
      <div
        data-state={presence.state}
        className="fade no-print absolute inset-0 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="print-title"
        data-state={presence.state}
        className="pop print-panel absolute inset-6 flex flex-col overflow-hidden rounded-2xl bg-background shadow-2xl"
      >
        <header className="no-print flex h-16 shrink-0 items-center gap-4 border-b border-border px-6">
          <div className="min-w-0">
            <h2 id="print-title" className="truncate text-lg font-medium">
              Print · Sales invoice {shown.invoice.number}
            </h2>
            <p className="truncate text-[13px] text-muted-foreground">
              {shown.invoice.customer.name} · {shown.invoice.lines.length} items · {formatMoney(total)} {shown.invoice.currency}
            </p>
          </div>
          <div className="ml-auto flex items-center gap-3">
            <span className="text-[13px] text-muted-foreground">Template</span>
            <TemplateSelect
              templates={templates}
              value={template.id}
              onChange={setTemplateId}
              onMakeDefault={onMakeDefault}
              onEdit={onEditTemplate}
              onCreate={onCreateTemplate}
              onManage={onManageTemplates}
            />
            <SegmentedControl aria-label="Zoom" value={zoom} options={ZOOM_OPTIONS} onChange={setZoom} />
            <Button variant="primary" onClick={() => window.print()} title="Print or save as PDF">
              <Printer />
              Print
            </Button>
            <Button ref={closeRef} variant="ghost" size="icon" aria-label="Close" onClick={onClose}>
              <X />
            </Button>
          </div>
        </header>
        <PagesCanvas template={template} invoice={shown.invoice} zoom={zoom} />
      </div>
    </div>,
    window.document.body,
  )
}
