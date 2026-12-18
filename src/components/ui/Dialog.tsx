import { useEffect, useRef, type ReactNode } from 'react'
import { Button } from './Button'

interface ConfirmDialogProps {
  open: boolean
  title: string
  description: ReactNode
  confirmLabel: string
  cancelLabel?: string
  destructive?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Confirmation built on the native <dialog>: focus trap and Esc come for free. */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  destructive,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onCancel={(e) => {
        e.preventDefault()
        onCancel()
      }}
      className="m-auto w-[400px] rounded-2xl border border-border bg-background p-6 text-foreground shadow-xl backdrop:bg-black/20 backdrop:backdrop-blur-sm"
    >
      <h2 className="text-lg font-medium">{title}</h2>
      <div className="mt-2 text-muted-foreground">{description}</div>
      <div className="mt-6 flex justify-end gap-2">
        <Button onClick={onCancel}>{cancelLabel}</Button>
        <Button
          variant="primary"
          className={destructive ? 'bg-destructive hover:bg-red-700' : undefined}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  )
}
