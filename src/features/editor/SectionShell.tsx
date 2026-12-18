import { ChevronDown, type LucideIcon } from 'lucide-react'
import { useId, type ReactNode } from 'react'
import { Switch } from '@/components/ui/Switch'
import { cn } from '@/lib/cn'

interface SectionShellProps {
  icon: LucideIcon
  title: string
  /** One-line state of the section shown when collapsed, e.g. "8 of 13 columns". */
  summary: string
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
  /** Sections that can be removed from the invoice entirely get a switch. */
  visible?: boolean
  onVisibleChange?: (visible: boolean) => void
  /** Sections without settings (only the switch) have no body and no chevron. */
  children?: ReactNode
}

/** Accordion item of the settings panel (structure follows the LB invoice template builder). */
export function SectionShell({
  icon: Icon,
  title,
  summary,
  expanded,
  onExpandedChange,
  visible,
  onVisibleChange,
  children,
}: SectionShellProps) {
  const contentId = useId()
  const hidden = visible === false

  return (
    <section className={cn('border-b border-border transition-colors duration-200 ease-snappy', expanded && children && 'bg-accent')}>
      <div className="flex items-center gap-3 px-4 py-3">
        <button
          type="button"
          aria-expanded={children ? expanded : undefined}
          aria-controls={children ? contentId : undefined}
          disabled={!children}
          onClick={() => onExpandedChange(!expanded)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:cursor-default"
        >
          <Icon className={cn('size-5 shrink-0', hidden ? 'text-muted-foreground' : 'text-foreground')} />
          <span className="min-w-0 flex-1">
            <span className={cn('block font-medium', hidden && 'text-muted-foreground')}>{title}</span>
            <span className="block truncate text-xs text-muted-foreground">{hidden ? 'Hidden on the invoice' : summary}</span>
          </span>
        </button>
        {onVisibleChange && visible !== undefined && (
          <Switch checked={visible} onCheckedChange={onVisibleChange} aria-label={`Show ${title.toLowerCase()} on the invoice`} />
        )}
        {children ? (
        <button
          type="button"
          aria-label={expanded ? `Collapse ${title}` : `Expand ${title}`}
          onClick={() => onExpandedChange(!expanded)}
          className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted"
        >
          <ChevronDown className={cn('size-4 transition-transform duration-200 ease-snappy', expanded && 'rotate-180')} />
        </button>
        ) : (
          <span className="size-7" aria-hidden />
        )}
      </div>
      {/* Height animates through grid rows 0fr → 1fr; collapsed content stays out of the tab order. */}
      {children && (
      <div
        id={contentId}
        inert={!expanded}
        className={cn(
          'grid transition-[grid-template-rows,opacity] duration-250 ease-snappy',
          expanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0',
        )}
      >
        <div className="min-h-0 overflow-hidden">
          <div className={cn('flex flex-col gap-4 px-4 pt-1 pb-5', hidden && 'opacity-60')}>{children}</div>
        </div>
      </div>
      )}
    </section>
  )
}

/** Small grey caption that groups controls inside a section. */
export function GroupLabel({ children }: { children: ReactNode }) {
  return <p className="text-[13px] text-muted-foreground">{children}</p>
}
