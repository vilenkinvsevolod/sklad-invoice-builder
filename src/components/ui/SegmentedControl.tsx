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
}

/** Segmented control with a thumb that slides to the selected option. */
export function SegmentedControl<T extends string>({ value, options, onChange, ...aria }: SegmentedControlProps<T>) {
  const refs = useRef(new Map<T, HTMLButtonElement>())
  const [thumb, setThumb] = useState<{ x: number; width: number } | null>(null)

  useLayoutEffect(() => {
    const el = refs.current.get(value)
    if (el) setThumb({ x: el.offsetLeft, width: el.offsetWidth })
  }, [value, options])

  return (
    <div
      role="radiogroup"
      aria-label={aria['aria-label']}
      className="relative inline-flex h-9 items-center rounded-[var(--radius-control)] bg-muted p-1"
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
            option.value === value && 'font-medium text-foreground',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
