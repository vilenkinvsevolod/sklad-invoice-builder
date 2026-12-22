import { Bell, CalendarDays, ChevronDown, Headphones, Moon, Sun } from 'lucide-react'
import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { useDismiss } from '@/lib/useDismiss'
import { usePresence } from '@/lib/usePresence'
import { useTheme } from '@/lib/useTheme'
import { Logo } from './Logo'

/**
 * Imitation of the live product's shell (header, main menu, organization switcher),
 * so the print scenario is seen in its real context. Only Sales → Sales invoice is wired;
 * other menu items are shown for context.
 */

const MENU: { label: string; items?: string[] }[] = [
  { label: 'Products' },
  { label: 'Purchasing', items: ['Goods receipt', 'Supplier return', 'Payments'] },
  { label: 'Sales', items: ['Sales invoice', 'Customer return', 'Payments'] },
  { label: 'Pricing' },
  { label: 'Inventory', items: ['Stock', 'Transfer', 'Stocktaking', 'Write-off'] },
  { label: 'Analytics', items: ['Turnover report', 'Stock movement history'] },
  { label: 'References', items: ['Counterparties', 'Warehouses', 'VAT', 'Currency rates'] },
  { label: 'Info', items: ['News', 'Help'] },
]

const NOT_IN_PROTOTYPE = 'Not part of the prototype'

interface AppShellProps {
  children: ReactNode
  /** Opens the sales invoices list. */
  onSalesInvoices: () => void
}

export function AppShell({ children, onSalesInvoices }: AppShellProps) {
  const { theme, toggle } = useTheme()

  return (
    <div className="app-shell flex h-full flex-col bg-page text-foreground">
      <header className="no-print relative flex h-[72px] shrink-0 items-center rounded-b-[22px] bg-card px-5">
        <button type="button" onClick={onSalesInvoices} aria-label="Drawer — sales invoices" className="shrink-0">
          <Logo className="h-9 w-[30px]" />
        </button>

        {/* On narrow screens the menu scrolls sideways instead of running under the logo and the actions. */}
        <nav
          aria-label="Main"
          className="flex min-w-0 flex-1 items-center justify-center-safe gap-1 overflow-x-auto px-4 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {MENU.map((entry) => (
            <MenuEntry key={entry.label} entry={entry} onSalesInvoices={onSalesInvoices} />
          ))}
        </nav>

        <p className="absolute top-1 right-5 text-[11px] text-primary">
          Main currency: <b className="font-medium">EUR</b>
          <span className="ml-3">USD: 0.92</span>
        </p>

        <div className="flex shrink-0 items-center gap-2 pt-3">
          <IconButton label={theme === 'dark' ? 'Light theme' : 'Dark theme'} onClick={toggle}>
            {theme === 'dark' ? <Sun /> : <Moon />}
          </IconButton>
          <IconButton label="Support">
            <Headphones />
          </IconButton>
          <IconButton label="Notifications">
            <Bell />
          </IconButton>
          <IconButton label="Calendar">
            <CalendarDays />
          </IconButton>
          <span
            title={NOT_IN_PROTOTYPE}
            className="flex h-9 items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 text-sm font-medium"
          >
            AGARO Coin Auction
            <ChevronDown className="size-4 text-muted-foreground" />
          </span>
        </div>
      </header>

      {/* relative: absolutely positioned bits (e.g. sr-only labels) stay inside the scroll area. */}
      <main className="app-main relative min-h-0 flex-1 overflow-auto">{children}</main>
    </div>
  )
}

function IconButton({ label, onClick, children }: { label: string; onClick?: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={onClick ? label : `${label} · ${NOT_IN_PROTOTYPE}`}
      onClick={onClick}
      className={cn(
        'flex size-9 items-center justify-center rounded-lg border border-border bg-muted/40 text-foreground [&_svg]:size-4',
        onClick ? 'transition-[background-color,transform] duration-150 ease-snappy hover:bg-muted active:scale-[0.97]' : 'cursor-default',
      )}
    >
      {children}
    </button>
  )
}

function MenuEntry({ entry, onSalesInvoices }: { entry: (typeof MENU)[number]; onSalesInvoices: () => void }) {
  const [open, setOpen] = useState(false)
  const presence = usePresence(open)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(ref, open, close)
  // The menu is fixed-positioned so the scrollable nav doesn't clip it.
  const [anchor, setAnchor] = useState<{ top: number; left: number } | null>(null)
  useLayoutEffect(() => {
    if (!open) return
    const place = () => {
      const r = ref.current?.getBoundingClientRect()
      if (r) setAnchor({ top: r.bottom + 4, left: r.left })
    }
    place()
    const nav = ref.current?.closest('nav')
    nav?.addEventListener('scroll', close)
    window.addEventListener('resize', close)
    return () => {
      nav?.removeEventListener('scroll', close)
      window.removeEventListener('resize', close)
    }
  }, [open, close])
  const current = entry.label === 'Sales'

  const base = 'inline-flex h-9 shrink-0 items-center gap-1 rounded-lg px-3 text-sm whitespace-nowrap transition-colors duration-150 xl:px-4'
  const look = current ? 'bg-accent font-medium text-brand' : 'text-foreground hover:bg-muted'

  if (!entry.items) {
    return (
      <span title={NOT_IN_PROTOTYPE} className={cn(base, look, 'cursor-default')}>
        {entry.label}
      </span>
    )
  }

  return (
    <div ref={ref} className="relative shrink-0">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-current={current ? 'page' : undefined}
        onClick={() => setOpen((v) => !v)}
        className={cn(base, look, open && !current && 'bg-muted')}
      >
        {entry.label}
        <ChevronDown className={cn('size-3.5 transition-transform duration-200 ease-snappy', open && 'rotate-180')} />
      </button>
      {presence.mounted && (
        <div
          role="menu"
          data-state={presence.state}
          style={anchor ?? undefined}
          className="pop fixed z-40 min-w-44 origin-top-left rounded-xl border border-border bg-popover p-1 shadow-lg"
        >
          {entry.items.map((item) => {
            const live = entry.label === 'Sales' && item === 'Sales invoice'
            return (
              <button
                key={item}
                type="button"
                role="menuitem"
                aria-disabled={!live}
                title={live ? undefined : NOT_IN_PROTOTYPE}
                onClick={() => {
                  if (!live) return
                  setOpen(false)
                  onSalesInvoices()
                }}
                className={cn(
                  'flex h-8 w-full items-center rounded-lg px-2.5 text-left text-sm whitespace-nowrap',
                  live ? 'hover:bg-muted' : 'cursor-default text-muted-foreground',
                )}
              >
                {item}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
