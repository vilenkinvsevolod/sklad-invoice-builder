import { ArrowLeft, Check, Pencil, Printer } from 'lucide-react'
import { useEffect, useReducer, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { ConfirmDialog } from '@/components/ui/Dialog'
import { FitInput, INLINE_FIELD } from '@/components/ui/Input'
import type { InvoiceTemplate } from '@/domain/template'
import { templateReducer } from '@/domain/templateReducer'
import { cn } from '@/lib/cn'
import type { BlockId } from '../preview/InvoiceDocument'
import { PreviewPane } from '../preview/PreviewPane'
import { ColumnsSection } from './sections/ColumnsSection'
import {
  ContactsSection,
  CounterpartySection,
  NoteSection,
  PaymentSection,
  ValiditySection,
  WarehouseSection,
} from './sections/DetailsSections'
import { LogoSection } from './sections/LogoSection'
import { TotalsSection } from './sections/TotalsSection'
import type { SectionProps } from './sections/types'

/** Settings panel order follows the order of blocks on the sheet. */
const SECTIONS: { id: BlockId; Component: (props: SectionProps) => React.ReactNode }[] = [
  { id: 'logo', Component: LogoSection },
  { id: 'contacts', Component: ContactsSection },
  { id: 'counterparty', Component: CounterpartySection },
  { id: 'validity', Component: ValiditySection },
  { id: 'warehouse', Component: WarehouseSection },
  { id: 'table', Component: ColumnsSection },
  { id: 'totals', Component: TotalsSection },
  { id: 'note', Component: NoteSection },
  { id: 'payment', Component: PaymentSection },
]

/** Compares what the user edits; the save timestamp is not a change. */
function sameContent(a: InvoiceTemplate, b: InvoiceTemplate): boolean {
  return JSON.stringify({ ...a, updatedAt: '' }) === JSON.stringify({ ...b, updatedAt: '' })
}

interface EditorPageProps {
  /** Last saved version; for a new template it is the unsaved default. */
  saved: InvoiceTemplate
  isNew: boolean
  onSave: (template: InvoiceTemplate) => void
  onBack: () => void
  /** Where the back button leads, e.g. "Sales invoices" when the editor was opened from printing. */
  backLabel?: string
}

export function EditorPage({ saved, isNew, onSave, onBack, backLabel = 'Invoice templates' }: EditorPageProps) {
  const [draft, dispatch] = useReducer(templateReducer, saved)
  const [expanded, setExpanded] = useState<BlockId | null>('table')
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [justSaved, setJustSaved] = useState(false)

  const dirty = isNew || !sameContent(draft, saved)

  // Warn before closing the tab with unsaved changes.
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [dirty])

  useEffect(() => {
    if (!justSaved) return
    const t = window.setTimeout(() => setJustSaved(false), 2000)
    return () => window.clearTimeout(t)
  }, [justSaved])

  const save = () => {
    onSave({ ...draft, name: draft.name.trim() || 'Untitled template' })
    setJustSaved(true)
  }

  const openBlock = (block: BlockId) => {
    setExpanded(block)
    document.getElementById(`section-${block}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  return (
    <div className="flex h-full flex-col">
      <header className="no-print flex h-16 shrink-0 items-center gap-4 border-b border-border bg-background px-6">
        <Button variant="ghost" className="-ml-2 text-muted-foreground" onClick={() => (dirty ? setConfirmLeave(true) : onBack())}>
          <ArrowLeft />
          {backLabel}
        </Button>
        <label className="group flex min-w-0 flex-1 items-center gap-2">
          <Pencil className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="sr-only">Template name</span>
          {/* No outline: the pencil says it is editable, the field stays a heading. */}
          <FitInput
            value={draft.name}
            onValueChange={(name) => dispatch({ type: 'rename', name })}
            placeholder="Untitled template"
            className={cn(INLINE_FIELD, 'h-9 max-w-[480px] min-w-0 text-lg font-medium')}
          />
        </label>
        <span
          aria-live="polite"
          className={cn('text-[13px]', dirty ? 'text-warning' : 'flex items-center gap-1 text-success')}
        >
          {dirty ? 'Unsaved changes' : justSaved ? <><Check className="size-4" /> Saved</> : null}
        </span>
        <Button onClick={() => window.print()} title="Print or save the sample invoice as PDF">
          <Printer />
          Print / PDF
        </Button>
        <Button variant="primary" onClick={save} disabled={!dirty}>
          Save
        </Button>
      </header>

      <div className="flex min-h-0 flex-1">
        <aside className="no-print relative z-10 w-[400px] shrink-0 border-r border-border bg-background" aria-label="Template settings">
          {/*
            The scroll area is as wide as the panel plus its scrollbar, so the bar appears outside the panel,
            over the edge of the preview, and opening a section never narrows the settings.
          */}
          <div className="absolute inset-y-0 left-0 w-max overflow-y-auto overscroll-contain [scrollbar-color:var(--color-border)_transparent]">
            {/* 400px panel minus its 1px border; relative keeps sr-only labels inside the scroll area. */}
            <div className="relative w-[399px]">
              {SECTIONS.map(({ id, Component }) => (
                <div key={id} id={`section-${id}`}>
                  <Component
                    template={draft}
                    dispatch={dispatch}
                    expanded={expanded === id}
                    onExpandedChange={(open) => setExpanded(open ? id : null)}
                  />
                </div>
              ))}
            </div>
          </div>
        </aside>
        <PreviewPane template={draft} activeBlock={expanded} onBlockClick={openBlock} />
      </div>

      <ConfirmDialog
        open={confirmLeave}
        title="Leave without saving?"
        description="Changes to this template will be lost."
        confirmLabel="Leave"
        destructive
        onCancel={() => setConfirmLeave(false)}
        onConfirm={() => {
          setConfirmLeave(false)
          onBack()
        }}
      />
    </div>
  )
}
