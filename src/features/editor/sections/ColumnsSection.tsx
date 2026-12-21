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
import { Eye, EyeOff, GripVertical, RotateCcw, Table2 } from 'lucide-react'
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
  { value: 'code', label: 'Code · A' },
  { value: 'both', label: 'Both · A 21%' },
] as const satisfies readonly { value: VatDisplay; label: string }[]

/** Requirements 1 and 2: rename columns; show and hide columns, VAT amount included. */
export function ColumnsSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const visible = template.columns.filter((c) => c.visible)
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

      {/* One list of all columns: hidden ones stay in place, dimmed, so showing or hiding never moves anything. */}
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
          <SortableContext items={template.columns.map((c) => c.key)} strategy={verticalListSortingStrategy}>
            <ul className="flex flex-col gap-1">
              {template.columns.map((column) => (
                <SortableColumn key={column.key} column={column} dispatch={dispatch} canHide={!lastOne} />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      </div>

      {/* Caption → control is 4px everywhere, as in Field (Figma forms); groups are 16px apart. */}
      <div className="flex flex-col gap-1">
        <GroupLabel>Display</GroupLabel>
        <Checkbox
          className="min-h-0"
          label="Show full product names"
          checked={template.fullProductNames}
          onCheckedChange={(value) => dispatch({ type: 'setFullProductNames', value })}
        />
      </div>

      {/* Codes come from References → VAT; totals always print the rate next to a code. */}
      <div className="flex flex-col gap-1">
        <GroupLabel>VAT display</GroupLabel>
        <SegmentedControl
          fullWidth
          aria-label="VAT display"
          value={template.vatDisplay}
          options={VAT_DISPLAY_OPTIONS}
          onChange={(value) => dispatch({ type: 'setVatDisplay', value })}
        />
      </div>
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
  const hidden = !column.visible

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
        className={cn(
          'flex h-9 w-7 cursor-grab items-center justify-center text-muted-foreground active:cursor-grabbing',
          hidden && 'opacity-50',
        )}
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
          disabled={hidden}
          title={hidden ? `${meta.hint}. Hidden on the invoice` : meta.hint}
          onValueChange={(label) => dispatch({ type: 'renameColumn', key: column.key, label })}
          className={cn(
            'h-8 rounded-lg border-transparent hover:border-border',
            hidden && 'text-muted-foreground opacity-60 hover:border-transparent disabled:bg-transparent',
          )}
        />
      </div>
      {renamed && !hidden && (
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
        disabled={!hidden && !canHide}
        title={hidden ? 'Show column' : canHide ? 'Hide column' : 'The table needs at least one column'}
        aria-label={`${hidden ? 'Show' : 'Hide'} column ${meta.defaultLabel}`}
        onClick={() => dispatch({ type: 'toggleColumn', key: column.key, visible: hidden })}
        className={cn(hidden && 'text-muted-foreground')}
      >
        {hidden ? <Eye /> : <EyeOff />}
      </Button>
    </li>
  )
}
