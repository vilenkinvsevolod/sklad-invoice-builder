import { Check, ChevronDown, Pencil, Plus, SlidersHorizontal, Star } from 'lucide-react'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import type { InvoiceTemplate } from '@/domain/template'
import { cn } from '@/lib/cn'
import { usePresence } from '@/lib/usePresence'

interface TemplateSelectProps {
  templates: InvoiceTemplate[]
  value: string
  onChange: (id: string) => void
  /** Marks a template as the default for printing, right from its row. */
  onMakeDefault: (id: string) => void
  /** Opens the template in the editor. */
  onEdit: (id: string) => void
  /** Opens the editor with a new template, without going through the templates page. */
  onCreate: () => void
  onManage: () => void
}

/** Template picker for printing: each row can be made the default without leaving the list. */
export function TemplateSelect({ templates, value, onChange, onMakeDefault, onEdit, onCreate, onManage }: TemplateSelectProps) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const listId = useId()
  const presence = usePresence(open)
  const selected = templates.find((t) => t.id === value)

  useEffect(() => {
    if (!open) return
    setActive(Math.max(0, templates.findIndex((t) => t.id === value)))
    const onDown = (e: MouseEvent) => !rootRef.current?.contains(e.target as Node) && setOpen(false)
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open, templates, value])

  const choose = (id: string) => {
    onChange(id)
    setOpen(false)
    triggerRef.current?.focus()
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault()
      setOpen(true)
      return
    }
    if (!open) return
    if (e.key === 'Escape') {
      e.preventDefault()
      e.stopPropagation()
      setOpen(false)
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((i) => Math.min(templates.length - 1, i + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((i) => Math.max(0, i - 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const t = templates[active]
      if (t) choose(t.id)
    }
  }

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        onClick={() => setOpen((v) => !v)}
        className="flex h-9 w-[300px] items-center gap-2 rounded-[var(--radius-control)] border border-border bg-background px-3 text-left transition-[border-color,transform] duration-150 ease-snappy hover:border-muted-foreground/40 active:scale-[0.99]"
      >
        {selected?.isDefault && <Star className="size-4 shrink-0 fill-amber-400 text-amber-400" aria-label="Default" />}
        <span className="min-w-0 flex-1 truncate">{selected?.name ?? 'Choose a template'}</span>
        <ChevronDown className={cn('size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-snappy', open && 'rotate-180')} />
      </button>

      {presence.mounted && (
        <div
          data-state={presence.state}
          className="pop absolute top-full right-0 z-30 mt-1 w-[400px] origin-top rounded-xl border border-border bg-popover p-1 shadow-lg"
        >
          <ul id={listId} role="listbox" aria-label="Invoice templates" className="max-h-[320px] overflow-y-auto">
            {templates.map((t, i) => (
              <li
                key={t.id}
                role="option"
                aria-selected={t.id === value}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(t.id)}
                className={cn(
                  'flex h-10 cursor-pointer items-center gap-2 rounded-lg pr-1 pl-2 transition-colors duration-100',
                  i === active && 'bg-muted',
                )}
              >
                <Check className={cn('size-4 shrink-0 text-primary', t.id !== value && 'invisible')} />
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                {t.isDefault ? (
                  <span className="flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700 dark:bg-amber-400/15 dark:text-amber-300">
                    <Star className="size-3 fill-amber-400 text-amber-400" />
                    Default
                  </span>
                ) : (
                  <button
                    type="button"
                    title="Use by default for printing"
                    aria-label={`Make ${t.name} the default template`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onMakeDefault(t.id)
                    }}
                    className="flex h-7 items-center gap-1 rounded-lg px-2 text-xs text-muted-foreground transition-[background-color,color,transform] duration-150 ease-snappy hover:bg-background hover:text-foreground active:scale-[0.97]"
                  >
                    <Star className="size-3.5" />
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  title="Edit template"
                  aria-label={`Edit ${t.name}`}
                  onClick={(e) => {
                    e.stopPropagation()
                    setOpen(false)
                    onEdit(t.id)
                  }}
                  className="flex size-7 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-[background-color,color,transform] duration-150 ease-snappy hover:bg-background hover:text-foreground active:scale-[0.97]"
                >
                  <Pencil className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <div className="my-1 h-px bg-border" />
          <MenuAction
            icon={<Plus />}
            label="Create new template"
            onClick={() => {
              setOpen(false)
              onCreate()
            }}
          />
          <MenuAction
            icon={<SlidersHorizontal />}
            label="Manage templates"
            onClick={() => {
              setOpen(false)
              onManage()
            }}
          />
        </div>
      )}
    </div>
  )
}

function MenuAction({ icon, label, onClick }: { icon: ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex h-10 w-full items-center gap-2 rounded-lg px-2 text-left text-muted-foreground transition-colors duration-100 hover:bg-muted hover:text-foreground [&_svg]:size-4"
    >
      {icon}
      {label}
    </button>
  )
}
