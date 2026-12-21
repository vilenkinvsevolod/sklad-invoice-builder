import { CalendarDays, ChevronLeft, ChevronRight } from 'lucide-react'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react'
import { addDays, formatDate, formatShortDate, parseDate, todayIso } from '@/domain/format'
import { cn } from '@/lib/cn'
import { useDismiss } from '@/lib/useDismiss'
import { usePresence } from '@/lib/usePresence'
import { Input } from './Input'

interface DateInputProps {
  id?: string
  /** ISO date, yyyy-mm-dd. */
  value: string
  onChange: (iso: string) => void
  /** Earliest and latest selectable dates, ISO. */
  min?: string
  max?: string
  className?: string
}

const CALENDAR_WIDTH = 288

const clampDate = (iso: string, min?: string, max?: string): string =>
  min && iso < min ? min : max && iso > max ? max : iso

/**
 * Date field in the product format dd.mm.yy (two-digit year, as in every date input of the product): the date can be typed or picked in the calendar.
 * A typed date is applied on Enter or when the field loses focus; an invalid one is reverted.
 */
export function DateInput({ id, value, onChange, min, max, className }: DateInputProps) {
  const [draft, setDraft] = useState<string | null>(null)
  const [open, setOpen] = useState(false)
  const [at, setAt] = useState({ top: 0, left: 0, above: false })
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const presence = usePresence(open)

  const close = useCallback(() => setOpen(false), [])
  useDismiss(rootRef, open, close)

  // The calendar is positioned on the screen, so it would detach from the field on scroll.
  useEffect(() => {
    if (!open) return
    const onScroll = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) close()
    }
    window.addEventListener('scroll', onScroll, true)
    window.addEventListener('resize', close)
    return () => {
      window.removeEventListener('scroll', onScroll, true)
      window.removeEventListener('resize', close)
    }
  }, [open, close])

  const commit = () => {
    if (draft === null) return
    const iso = parseDate(draft)
    if (iso) onChange(clampDate(iso, min, max))
    setDraft(null)
  }

  const toggle = () => {
    if (open) return close()
    const field = rootRef.current?.getBoundingClientRect()
    if (!field) return
    const below = window.innerHeight - field.bottom > 340
    setAt({ top: below ? field.bottom + 4 : field.top - 4, left: Math.max(8, field.right - CALENDAR_WIDTH), above: !below })
    setOpen(true)
  }

  return (
    <div ref={rootRef} className={cn('relative', className)}>
      <Input
        id={id}
        inputMode="numeric"
        placeholder="dd.mm.yy"
        value={draft ?? formatShortDate(value)}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit()
          if (e.key === 'Escape' && draft !== null) {
            e.stopPropagation()
            setDraft(null)
          }
        }}
        className="pr-9 tabular-nums"
      />
      <button
        ref={triggerRef}
        type="button"
        aria-label="Choose a date"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={toggle}
        className="absolute top-1/2 right-1 flex size-7 -translate-y-1/2 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <CalendarDays className="size-4" />
      </button>
      {presence.mounted && (
        <div
          role="dialog"
          aria-label="Calendar"
          data-state={presence.state}
          style={{ top: at.top, left: at.left, width: CALENDAR_WIDTH }}
          className={cn(
            'pop fixed z-40 rounded-xl border border-border bg-popover p-3 shadow-lg',
            at.above ? '-translate-y-full origin-bottom-right' : 'origin-top-right',
          )}
        >
          <Calendar
            value={value}
            min={min}
            max={max}
            onSelect={(iso) => {
              onChange(iso)
              close()
              triggerRef.current?.focus()
            }}
          />
        </div>
      )}
    </div>
  )
}

/* ---------- Calendar ---------- */

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']
const MONTH_TITLE = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })

/** "2026-12" → "2027-01" and back. */
function shiftMonth(month: string, by: number): string {
  const date = new Date(`${month}-01T00:00:00Z`)
  date.setUTCMonth(date.getUTCMonth() + by)
  return date.toISOString().slice(0, 7)
}

/** The same day of the month in another month, or that month's last day: 31.01 → 28.02. */
function sameDay(day: string, month: string): string {
  const last = addDays(`${shiftMonth(month, 1)}-01`, -1)
  const candidate = `${month}-${day.slice(8)}`
  return candidate > last ? last : candidate
}

/** 6 weeks starting on the Monday on or before the 1st, so every month has the same height. */
function monthDays(month: string): string[] {
  const first = `${month}-01`
  const offset = (new Date(`${first}T00:00:00Z`).getUTCDay() + 6) % 7
  return Array.from({ length: 42 }, (_, i) => addDays(first, i - offset))
}

interface CalendarProps {
  value: string
  min?: string
  max?: string
  onSelect: (iso: string) => void
}

/** Month grid; arrows move by day and week, Page Up / Page Down by month, Enter picks. */
function Calendar({ value, min, max, onSelect }: CalendarProps) {
  const [focused, setFocused] = useState(value)
  const month = focused.slice(0, 7)
  const gridRef = useRef<HTMLTableElement>(null)
  const today = todayIso()
  const disabled = (iso: string) => (min !== undefined && iso < min) || (max !== undefined && iso > max)

  // Keyboard focus follows the focused day, including the first render.
  useLayoutEffect(() => {
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-date="${focused}"]`)?.focus()
  }, [focused])

  const move = (iso: string) => setFocused(clampDate(iso, min, max))

  const onKeyDown = (e: KeyboardEvent) => {
    const step: Record<string, () => string> = {
      ArrowLeft: () => addDays(focused, -1),
      ArrowRight: () => addDays(focused, 1),
      ArrowUp: () => addDays(focused, -7),
      ArrowDown: () => addDays(focused, 7),
      PageUp: () => sameDay(focused, shiftMonth(month, -1)),
      PageDown: () => sameDay(focused, shiftMonth(month, 1)),
    }
    const next = step[e.key]
    if (!next) return
    e.preventDefault()
    move(next())
  }

  const prevMonth = shiftMonth(month, -1)
  const nextMonth = shiftMonth(month, 1)
  const canPrev = !min || addDays(`${month}-01`, -1) >= min
  const canNext = !max || `${nextMonth}-01` <= max

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          aria-label="Previous month"
          disabled={!canPrev}
          onClick={() => move(sameDay(focused, prevMonth))}
          className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronLeft className="size-4" />
        </button>
        <p aria-live="polite" className="text-sm font-medium">
          {MONTH_TITLE.format(new Date(`${month}-01T00:00:00Z`))}
        </p>
        <button
          type="button"
          aria-label="Next month"
          disabled={!canNext}
          onClick={() => move(sameDay(focused, nextMonth))}
          className="flex size-7 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground disabled:pointer-events-none disabled:opacity-40"
        >
          <ChevronRight className="size-4" />
        </button>
      </div>
      <table ref={gridRef} role="grid" className="w-full border-collapse text-[13px]" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {WEEKDAYS.map((d) => (
              <th key={d} scope="col" className="pb-1 text-center text-xs font-normal text-muted-foreground">
                {d}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: 6 }, (_, week) => (
            <tr key={week}>
              {monthDays(month)
                .slice(week * 7, week * 7 + 7)
                .map((iso) => {
                  const selected = iso === value
                  const outside = iso.slice(0, 7) !== month
                  return (
                    <td key={iso} role="gridcell" aria-selected={selected} className="p-0 text-center">
                      <button
                        type="button"
                        data-date={iso}
                        tabIndex={iso === focused ? 0 : -1}
                        disabled={disabled(iso)}
                        aria-current={iso === today ? 'date' : undefined}
                        aria-label={formatDate(iso)}
                        onClick={() => onSelect(iso)}
                        className={cn(
                          'mx-auto flex size-9 items-center justify-center rounded-lg tabular-nums transition-colors duration-150 ease-snappy',
                          'hover:bg-muted disabled:pointer-events-none disabled:opacity-30',
                          outside && 'text-muted-foreground',
                          iso === today && !selected && 'font-medium text-primary',
                          selected && 'bg-primary text-primary-foreground hover:bg-primary-active',
                        )}
                      >
                        {Number(iso.slice(8))}
                      </button>
                    </td>
                  )
                })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
