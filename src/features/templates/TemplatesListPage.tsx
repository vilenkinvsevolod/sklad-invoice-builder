import { ArrowLeft, Copy, FilePlus2, MoreHorizontal, Pencil, RotateCcw, Star, Trash2 } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { formatDate } from '@/domain/format'
import { SAMPLE_INVOICES } from '@/domain/sampleInvoices'
import type { InvoiceTemplate } from '@/domain/template'
import { usePresence } from '@/lib/usePresence'
import { InvoicePages } from '../preview/InvoiceDocument'

interface TemplatesListPageProps {
  templates: InvoiceTemplate[]
  onOpen: (id: string) => void
  onCreate: () => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  onMakeDefault: (id: string) => void
  onResetAll: () => void
  /** Back to the sales invoices list — templates are a settings page of printing. */
  onBack: () => void
}

const THUMB_SCALE = 0.3

export function TemplatesListPage({
  templates,
  onOpen,
  onCreate,
  onDuplicate,
  onDelete,
  onMakeDefault,
  onResetAll,
  onBack,
}: TemplatesListPageProps) {
  const [toDelete, setToDelete] = useState<InvoiceTemplate | null>(null)
  const [confirmReset, setConfirmReset] = useState(false)

  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-6 px-10 py-8">
      <div className="flex items-center justify-between gap-4">
        <div className="-ml-2 flex items-start gap-1">
          <Button variant="ghost" size="icon" className="mt-0.5" aria-label="Back to sales invoices" title="Back to sales invoices" onClick={onBack}>
            <ArrowLeft />
          </Button>
          <div>
            <h1 className="text-2xl">Invoice templates</h1>
            <p className="mt-1 text-muted-foreground">
              The default template opens first when an invoice is printed from a sales document.
            </p>
          </div>
        </div>
        <Button variant="primary" onClick={onCreate}>
          <FilePlus2 />
          New template
        </Button>
      </div>

      <ul className="grid grid-cols-[repeat(auto-fill,minmax(260px,1fr))] gap-6">
        {templates.map((template) => (
          <li
            key={template.id}
            className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-background transition-[box-shadow,transform] duration-200 ease-snappy hover:-translate-y-0.5 hover:shadow-md"
          >
            <button
              type="button"
              onClick={() => onOpen(template.id)}
              aria-label={`Edit ${template.name}`}
              className="relative h-[260px] overflow-hidden bg-muted"
            >
              <div
                className="pointer-events-none absolute top-5 left-1/2 flex origin-top flex-col text-left transition-transform duration-300 ease-snappy"
                style={{ transform: `translateX(-50%) scale(${THUMB_SCALE})`, width: 794 }}
                aria-hidden
              >
                <InvoicePages template={template} invoice={SAMPLE_INVOICES.short.invoice} maxPages={1} />
              </div>
            </button>
            <div className="flex items-start gap-2 border-t border-border p-4">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 font-medium">
                  {template.isDefault && <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" aria-label="Default" />}
                  <span className="truncate">{template.name}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {template.isDefault ? 'Default · ' : ''}Saved {formatDate(template.updatedAt.slice(0, 10))}
                </p>
              </div>
              <CardMenu
                template={template}
                canDelete={templates.length > 1}
                onOpen={onOpen}
                onDuplicate={onDuplicate}
                onMakeDefault={onMakeDefault}
                onDelete={() => setToDelete(template)}
              />
            </div>
          </li>
        ))}
      </ul>

      <footer className="flex justify-end border-t border-border pt-4">
        <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={() => setConfirmReset(true)}>
          <RotateCcw />
          Reset prototype data
        </Button>
      </footer>

      <ConfirmDialog
        open={toDelete !== null}
        title="Delete template?"
        description={
          <>
            «{toDelete?.name}» will be deleted.
            {toDelete?.isDefault && ' Another template becomes the default.'}
          </>
        }
        confirmLabel="Delete"
        destructive
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (toDelete) onDelete(toDelete.id)
          setToDelete(null)
        }}
      />
      <ConfirmDialog
        open={confirmReset}
        title="Reset prototype data?"
        description="All templates in this browser are replaced with the starting ones."
        confirmLabel="Reset"
        destructive
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          onResetAll()
          setConfirmReset(false)
        }}
      />
    </div>
  )
}

interface CardMenuProps {
  template: InvoiceTemplate
  canDelete: boolean
  onOpen: (id: string) => void
  onDuplicate: (id: string) => void
  onMakeDefault: (id: string) => void
  onDelete: () => void
}

function CardMenu({ template, canDelete, onOpen, onDuplicate, onMakeDefault, onDelete }: CardMenuProps) {
  const [open, setOpen] = useState(false)
  const presence = usePresence(open)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === 'Escape' : !ref.current?.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('mousedown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const item = (label: string, Icon: typeof Copy, action: () => void, options: { destructive?: boolean; disabled?: boolean } = {}) => (
    <button
      type="button"
      role="menuitem"
      disabled={options.disabled}
      onClick={() => {
        setOpen(false)
        action()
      }}
      className={`flex h-9 w-full items-center gap-2 rounded-lg px-3 text-left transition-colors duration-100 hover:bg-muted disabled:pointer-events-none disabled:opacity-50 ${options.destructive ? 'text-destructive' : ''}`}
    >
      <Icon className="size-4" />
      {label}
    </button>
  )

  return (
    <div ref={ref} className="relative">
      <Button size="icon-sm" variant="ghost" aria-label={`Actions for ${template.name}`} aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <MoreHorizontal />
      </Button>
      {presence.mounted && (
        <div
          role="menu"
          data-state={presence.state}
          className="pop absolute right-0 bottom-9 z-20 w-52 origin-bottom-right rounded-xl border border-border bg-background p-1 shadow-lg"
        >
          {item('Edit', Pencil, () => onOpen(template.id))}
          {item('Duplicate', Copy, () => onDuplicate(template.id))}
          {item('Make default', Star, () => onMakeDefault(template.id), { disabled: template.isDefault })}
          <div className="my-1 h-px bg-border" />
          {item('Delete', Trash2, onDelete, { destructive: true, disabled: !canDelete })}
        </div>
      )}
    </div>
  )
}
