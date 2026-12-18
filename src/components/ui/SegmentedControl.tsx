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

export function SegmentedControl<T extends string>({ value, options, onChange, ...aria }: SegmentedControlProps<T>) {
  return (
    <div role="radiogroup" aria-label={aria['aria-label']} className="inline-flex h-9 items-center rounded-[var(--radius-control)] bg-muted p-1">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="radio"
          aria-checked={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn(
            'h-7 rounded-lg px-3 text-[13px] whitespace-nowrap text-muted-foreground transition-colors',
            option.value === value && 'bg-background font-medium text-foreground shadow-sm',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
