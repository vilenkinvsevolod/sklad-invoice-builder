import { ChevronDown, GripVertical, Pin, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { cn } from '@/lib/cn'
import type { ColumnPrefs, SortDir } from './columnPrefs'

interface PanelColumn {
  key: string
  label: string
  sortable?: boolean
  /** Can't be hidden (the document number). */
  locked?: boolean
}

interface ColumnsPanelProps {
  open: boolean
  columns: PanelColumn[]
  prefs: ColumnPrefs
  onSave: (prefs: ColumnPrefs) => void
  onClose: () => void
}

/**
 * "Columns" side panel, as in the live product: default sorting, pinned columns, which columns are shown
 * and in what order. Changes are a draft until "Save changes"; "Close" drops them.
 */
export function ColumnsPanel({ open, columns, prefs, onSave, onClose }: ColumnsPanelProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [draft, setDraft] = useState(prefs)
  const [dragging, setDragging] = useState<string | null>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) {
      setDraft(prefs)
      dialog.showModal()
    }
    if (!open && dialog.open) dialog.close()
  }, [open, prefs])

  const byKey = new Map(columns.map((c) => [c.key, c]))
  const sortable = columns.filter((c) => c.sortable)
  const toggleIn = (list: string[], key: string) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key])

  const moveBefore = (key: string, target: string) => {
    if (key === target) return
    setDraft((d) => {
      const order = d.order.filter((k) => k !== key)
      order.splice(order.indexOf(target), 0, key)
      return { ...d, order }
    })
  }

  return (
    <dialog
      ref={ref}
      aria-labelledby="columns-panel-title"
      onCancel={(e) => {
        e.preventDefault()
        onClose()
      }}
      onClick={(e) => e.target === e.currentTarget && onClose()}
      className="sheet-right fixed inset-y-0 right-0 left-auto m-0 h-full open:flex max-h-none w-[360px] max-w-full flex-col border-l border-border bg-background p-0 text-foreground shadow-xl"
    >
      <div className="flex items-start gap-2 px-4 pt-4">
        <div className="min-w-0 flex-1">
          <h2 id="columns-panel-title" className="font-medium">
            Columns
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Enable or disable the columns you need to set the right view of the table</p>
        </div>
        <button type="button" aria-label="Close" onClick={onClose} className="flex size-8 shrink-0 items-center justify-center rounded-md hover:bg-muted">
          <X className="size-4" />
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-4">
        <section className="flex flex-col gap-2">
          <h3 className="text-sm font-medium">Default sorting</h3>
          <div className="flex gap-2">
            <PanelSelect
              label="Default sorting column"
              value={draft.sort.key}
              onChange={(key) => setDraft((d) => ({ ...d, sort: { ...d.sort, key } }))}
              options={sortable.map((c) => ({ value: c.key, label: c.label }))}
              className="flex-1"
            />
            <PanelSelect
              label="Default sorting direction"
              value={draft.sort.dir}
              onChange={(dir) => setDraft((d) => ({ ...d, sort: { ...d.sort, dir: dir as SortDir } }))}
              options={[
                { value: 'asc', label: 'Ascending' },
                { value: 'desc', label: 'Descending' },
              ]}
              className="w-[140px]"
            />
          </div>
        </section>

        <section className="mt-5 flex flex-col gap-1">
          <h3 className="text-sm font-medium">Pinned</h3>
          <p className="text-sm text-muted-foreground">Pin columns with the pin icon to keep them visible while scrolling</p>
        </section>

        <section className="mt-5 flex flex-col">
          <h3 className="mb-1 text-sm font-medium">Columns</h3>
          <ul aria-label="Columns" className="flex flex-col">
            {draft.order.map((key) => {
              const c = byKey.get(key)
              if (!c) return null
              const pinned = draft.pinned.includes(key)
              return (
                <li
                  key={key}
                  draggable
                  onDragStart={(e) => {
                    setDragging(key)
                    e.dataTransfer.effectAllowed = 'move'
                  }}
                  onDragOver={(e) => {
                    e.preventDefault()
                    if (dragging) moveBefore(dragging, key)
                  }}
                  onDragEnd={() => setDragging(null)}
                  className={cn('group/col flex h-8 items-center gap-1 rounded-md pr-1 hover:bg-muted', dragging === key && 'opacity-50')}
                >
                  <Checkbox
                    label={c.label}
                    checked={!draft.hidden.includes(key)}
                    disabled={c.locked}
                    onCheckedChange={() => setDraft((d) => ({ ...d, hidden: toggleIn(d.hidden, key) }))}
                    className="min-h-8 min-w-0 flex-1 pl-1 text-sm"
                  />
                  <button
                    type="button"
                    aria-label={`${pinned ? 'Unpin' : 'Pin'} ${c.label}`}
                    aria-pressed={pinned}
                    onClick={() => setDraft((d) => ({ ...d, pinned: toggleIn(d.pinned, key) }))}
                    className={cn(
                      'flex size-6 items-center justify-center rounded-md hover:bg-background',
                      pinned ? 'text-primary' : 'text-muted-foreground opacity-0 group-hover/col:opacity-100 focus-visible:opacity-100',
                    )}
                  >
                    <Pin className={cn('size-3.5', pinned && 'fill-current')} />
                  </button>
                  <span aria-hidden title="Drag to reorder" className="flex size-6 cursor-grab items-center justify-center text-muted-foreground">
                    <GripVertical className="size-4" />
                  </span>
                </li>
              )
            })}
          </ul>
        </section>
      </div>

      <div className="flex flex-col gap-2 border-t border-border p-4">
        <Button variant="primary" onClick={() => onSave(draft)}>
          Save changes
        </Button>
        <Button onClick={onClose}>Close</Button>
      </div>
    </dialog>
  )
}

function PanelSelect({
  label,
  value,
  onChange,
  options,
  className,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  options: { value: string; label: string }[]
  className?: string
}) {
  return (
    <label className={cn('relative flex h-9 items-center', className)}>
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-9 w-full appearance-none truncate rounded-[var(--radius-control)] border border-input bg-background pr-8 pl-3 text-sm outline-none focus:border-ring"
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-3 size-4 text-muted-foreground" />
    </label>
  )
}
