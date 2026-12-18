import { forwardRef, type ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'

type Variant = 'primary' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'destructive-outline'
type Size = 'md' | 'sm' | 'icon' | 'icon-sm'

const VARIANT: Record<Variant, string> = {
  primary: 'bg-primary text-primary-foreground hover:bg-primary-active',
  outline: 'border border-border bg-background hover:bg-muted',
  secondary: 'bg-accent text-accent-foreground hover:bg-accent-strong',
  ghost: 'hover:bg-muted',
  destructive: 'text-destructive hover:bg-destructive/10',
  /** Destructive actions in dialogs: red outline, as in the Figma designs. */
  'destructive-outline': 'border border-destructive bg-background text-destructive hover:bg-destructive/10',
}

const SIZE: Record<Size, string> = {
  md: 'h-9 px-4 gap-2 rounded-[var(--radius-control)]',
  sm: 'h-8 px-3 gap-1.5 rounded-lg text-[13px]',
  icon: 'size-9 rounded-[var(--radius-control)]',
  'icon-sm': 'size-7 rounded-lg',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'outline', size = 'md', className, type = 'button', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(
        'inline-flex shrink-0 items-center justify-center font-medium whitespace-nowrap select-none',
        // Instant feedback on press: a slight scale with a strong ease-out.
        'transition-[background-color,border-color,color,box-shadow,transform] duration-150 ease-snappy active:scale-[0.97]',
        'disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0',
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...props}
    />
  )
})
