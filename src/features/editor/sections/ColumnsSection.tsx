import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { EyeOff, GripVertical, Plus, RotateCcw, Table2 } from 'lucide-react'
import type { Dispatch } from 'react'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { Field, FitInput } from '@/components/ui/Input'
import { COLUMN_META, type ColumnConfig, type VatDisplay } from '@/domain/template'
import type { TemplateAction } from '@/domain/templateReducer'
import { cn } from '@/lib/cn'
import { PRINT_LIMITS } from '../../preview/sheet'
import { GroupLabel, SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

const VAT_DISPLAY_OPTIONS = [
  { value: 'rate', label: 'Rate · 21%' },
  { value: 'code', label: 'Code · A, B, C' },
] as const satisfies readonly { value: VatDisplay; label: string }[]

/** Requirements 1 and 2: rename columns; add and hide columns, VAT amount included. */
export function ColumnsSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const visible = template.columns.filter((c) => c.visible)
  const hidden = template.columns.filter((c) => !c.visible)
  const lastOne = visible.length === 1

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return
    const toIndex = template.columns.findIndex((c) => c.key === over.id)
    dispatch({ type: 'moveColumn', key: active.id as ColumnConfig['key'], toIndex })
  }

  return (
    <SectionShell
      icon={Table2}
      title="Items table"
      summary={`${visible.length} of ${template.columns.length} columns`}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
    >
      <Field label="Heading above the table" htmlFor="tpl-title">
        <FitInput
          id="tpl-title"
          value={template.title}
          placeholder="Invoice"
          printLimit={PRINT_LIMITS.heading}
          onValueChange={(title) => dispatch({ type: 'setTitle', title })}
        />
      </Field>

      <div className="flex flex-col gap-1">
        <div className="flex justify-end">
          <Button
            size="sm"
            variant="ghost"
            className="-mr-2 text-muted-foreground"
            title="Restore default columns, their order and names"
            onClick={() => dispatch({ type: 'resetColumns' })}
          >
            <RotateCcw />
            Reset
          </Button>
        </div>
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
          <SortableContext items={visible.map((c) => c.key)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-1">
              {visible.map((column) => (
                <SortableColumn key={column.key} column={column} dispatch={dispatch} canHide={!lastOne} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>

      <div className="flex flex-col gap-2">
        <GroupLabel>Display</GroupLabel>
        <div className="flex flex-col gap-0.5">
          <Checkbox
            label="Show full product names"
            checked={template.fullProductNames}
            onCheckedChange={(value) => dispatch({ type: 'setFullProductNames', value })}
          />
          <p className="pl-6 text-xs text-muted-foreground">Otherwise a name stays on one line and is cut with “…”.</p>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-[13px] text-muted-foreground">VAT shown as</span>
          <SegmentedControl
            aria-label="VAT shown as"
            value={template.vatDisplay}
            options={VAT_DISPLAY_OPTIONS}
            onChange={(value) => dispatch({ type: 'setVatDisplay', value })}
          />
          <p className="text-xs text-muted-foreground">
            Applies to the VAT column and totals. Codes come from the VAT rates reference, e.g. A, B, C, D in Austria.
          </p>
        </div>
      </div>

      {hidden.length > 0 && (
        <div className="flex flex-col gap-1">
          <GroupLabel>Add a column</GroupLabel>
          <ul className="flex flex-wrap gap-2">
            {hidden.map((column) => (
              <li key={column.key}>
                <Button
                  size="sm"
                  title={COLUMN_META[column.key].hint}
                  onClick={() => dispatch({ type: 'toggleColumn', key: column.key, visible: true })}
                >
                  <Plus />
                  {column.label.trim() || COLUMN_META[column.key].defaultLabel}
                  {COLUMN_META[column.key].vat && <VatTag />}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </SectionShell>
  )
}

interface SortableColumnProps {
  column: ColumnConfig
  dispatch: Dispatch<TemplateAction>
  canHide: boolean
}

function SortableColumn({ column, dispatch, canHide }: SortableColumnProps) {
  const meta = COLUMN_META[column.key]
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: column.key,
  })
  const renamed = column.label.trim() !== '' && column.label !== meta.defaultLabel
  const inputId = `col-${column.key}`

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        'flex items-center gap-1 rounded-[var(--radius-control)] bg-background pr-1',
        isDragging && 'relative z-10 shadow-md',
      )}
    >
      <button
        ref={setActivatorNodeRef}
        type="button"
        aria-label={`Move column ${meta.defaultLabel}`}
        className="flex h-9 w-7 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing"
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-4" />
      </button>
      <div className="relative min-w-0 flex-1">
        <label htmlFor={inputId} className="sr-only">
          Header of column {meta.defaultLabel}
        </label>
        <FitInput
          id={inputId}
          value={column.label}
          placeholder={meta.defaultLabel}
          onValueChange={(label) => dispatch({ type: 'renameColumn', key: column.key, label })}
          className={cn('h-8 rounded-lg border-transparent hover:border-border', meta.vat && 'pr-12')}
        />
        {meta.vat && (
          <span className="pointer-events-none absolute top-1/2 right-2 -translate-y-1/2">
            <VatTag />
          </span>
        )}
      </div>
      {renamed && (
        <Button
          size="icon-sm"
          variant="ghost"
          title={`Restore “${meta.defaultLabel}”`}
          aria-label={`Restore default name of ${meta.defaultLabel}`}
          onClick={() => dispatch({ type: 'renameColumn', key: column.key, label: meta.defaultLabel })}
        >
          <RotateCcw />
        </Button>
      )}
      <Button
        size="icon-sm"
        variant="ghost"
        disabled={!canHide}
        title={canHide ? 'Hide column' : 'The table needs at least one column'}
        aria-label={`Hide column ${meta.defaultLabel}`}
        onClick={() => dispatch({ type: 'toggleColumn', key: column.key, visible: false })}
      >
        <EyeOff />
      </Button>
    </li>
  )
}

function VatTag() {
  return <span className="rounded-full bg-warning-subtle px-1.5 text-[11px] leading-4 font-medium text-warning">VAT</span>
}
