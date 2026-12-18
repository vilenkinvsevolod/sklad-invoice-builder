import { forwardRef, type InputHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

const FIELD =
  'w-full border border-border bg-background px-3 text-foreground placeholder:text-muted-foreground ' +
  'transition-colors hover:border-neutral-300 focus:border-primary focus:outline-none disabled:bg-muted'

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...props },
  ref,
) {
  return <input ref={ref} className={cn(FIELD, 'h-9 rounded-[var(--radius-control)]', className)} {...props} />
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
