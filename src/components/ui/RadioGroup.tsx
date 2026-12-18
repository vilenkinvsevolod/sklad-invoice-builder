import { useId, type ReactNode } from 'react'
import { cn } from '@/lib/cn'

interface RadioOption<T extends string> {
  value: T
  label: ReactNode
  /** Muted example after the label, e.g. "21%". */
  hint?: ReactNode
}

interface RadioGroupProps<T extends string> {
  value: T
  options: readonly RadioOption<T>[]
  onChange: (value: T) => void
  'aria-label': string
}

/** Radio list with the same row height and indicator size as Checkbox. */
export function RadioGroup<T extends string>({ value, options, onChange, ...aria }: RadioGroupProps<T>) {
  const name = useId()
  return (
    <div role="radiogroup" aria-label={aria['aria-label']} className="flex flex-col">
      {options.map((o) => {
        const id = `${name}-${o.value}`
        const checked = o.value === value
        return (
          <div key={o.value} className="flex min-h-8 items-center gap-2">
            <input
              id={id}
              type="radio"
              name={name}
              value={o.value}
              checked={checked}
              onChange={() => onChange(o.value)}
              className={cn(
                'peer size-4 shrink-0 cursor-pointer appearance-none rounded-full border border-muted-foreground/50 bg-background',
                'transition-[border-color,border-width] duration-150 ease-snappy checked:border-[5px] checked:border-primary',
              )}
            />
            <label htmlFor={id} className="flex cursor-pointer items-baseline gap-2 select-none">
              {o.label}
              {o.hint && <span className="text-muted-foreground">{o.hint}</span>}
            </label>
          </div>
        )
      })}
    </div>
  )
}
