import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { fitText, type WidthLimit } from '@/lib/textFit'

const FIELD =
  'w-full border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground ' +
  'transition-colors duration-150 ease-snappy hover:border-muted-foreground/40 focus:border-primary focus:outline-none disabled:bg-muted'

/**
 * Text that is edited in place, like the template name: no box, no background, the caret shows it is editable.
 * For text that sits inside a row that already has its own box (column names), where a field box would nest.
 */
export const INLINE_FIELD = 'rounded-none border-0 bg-transparent px-0 focus-visible:outline-none disabled:bg-transparent'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(FIELD, 'h-9 rounded-[var(--radius-control)]', className)} {...props} />
})

export interface FitInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange'> {
  value: string
  onValueChange: (value: string) => void
  /** Width the text gets on the printed sheet, when it is narrower than the field. */
  printLimit?: WidthLimit
}

/**
 * Text field that takes only as many characters as fit up to its right edge
 * (and, with `printLimit`, as fit the caption's place on the printed sheet),
 * so text never scrolls inside the field or runs over neighbours on paper.
 */
export const FitInput = forwardRef<HTMLInputElement, FitInputProps>(function FitInput(
  { value, onValueChange, printLimit, ...props },
  ref,
) {
  return (
    <Input
      ref={ref}
      value={value}
      {...props}
      onChange={(e) => {
        const el = e.currentTarget
        const style = getComputedStyle(el)
        const font = style.font || `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
        // 2px keeps the caret visible at the end.
        const inner = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - 2
        let next = inner > 0 ? fitText(el.value, { font, width: inner }) : el.value
        if (printLimit) next = fitText(next, printLimit)
        onValueChange(next)
      }}
    />
  )
})

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(FIELD, 'min-h-20 resize-y rounded-[var(--radius-control)] py-2', className)} {...props} />
  },
)

interface FieldProps {
  label: string
  htmlFor: string
  children: React.ReactNode
  hint?: string
}

/** Label + control, grouped tightly (4px) as in the Figma forms. */
export function Field({ label, htmlFor, children, hint }: FieldProps) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={htmlFor} className="text-[13px] text-muted-foreground">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
