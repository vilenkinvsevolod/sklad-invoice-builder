import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from '@/lib/cn'

interface Option<T extends string> {
  value: T
  label: string
}

interface SegmentedControlProps<T extends string> {
  value: T
  options: readonly Option<T>[]
  onChange: (value: T) => void
  'aria-label': string
  /** Stretch to the container, options share the width equally (tabs in a panel). */
  fullWidth?: boolean
}

/** Segmented control with a thumb that slides to the selected option. */
export function SegmentedControl<T extends string>({ value, options, onChange, fullWidth, ...aria }: SegmentedControlProps<T>) {
  const refs = useRef(new Map<T, HTMLButtonElement>())
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null)

  const rootRef = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const measure = () => {
      const el = refs.current.get(value)
      if (el) setThumb({ x: el.offsetLeft, width: el.offsetWidth })
    }
    measure()
    // A stretched control changes size with its container.
    if (!fullWidth || !rootRef.current) return
    const observer = new ResizeObserver(measure)
    observer.observe(rootRef.current)
    return () => observer.disconnect()
  }, [value, options, fullWidth])

  return (
    <div
      ref={rootRef}
      role="radiogroup"
      aria-label={aria['aria-label']}
      className={cn('relative h-9 items-center rounded-[var(--radius-control)] bg-muted p-1', fullWidth ? 'flex w-full' : 'inline-flex')}
    >
      {thumb && (
        <span
          aria-hidden
          className="absolute top-1 left-0 h-7 rounded-lg bg-background shadow-sm transition-[transform,width] duration-200 ease-snappy"
          style={{ width: thumb.width, transform: `translateX(${thumb.x}px)` }}
        />
      )}
      {options.map((option) => (
        <button
          key={option.value}
          ref={(el) => {
            if (el) refs.current.set(option.value, el)
            else refs.current.delete(option.value)
          }}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'relative h-7 rounded-lg px-3 text-[13px] whitespace-nowrap text-muted-foreground transition-colors duration-150',
            fullWidth && 'flex-1',
            option.value === value && 'font-medium text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
