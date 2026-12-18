import { cn } from '@/lib/cn'

export type Section = 'documents' | 'templates'

interface AppHeaderProps {
  section: Section
  onNavigate: (section: Section) => void
}

const ITEMS: { id: Section; label: string }[] = [
  { id: 'documents', label: 'Sales invoices' },
  { id: 'templates', label: 'Invoice templates' },
]

/** Minimal product header of the prototype: the two places the scenario moves between. */
export function AppHeader({ section, onNavigate }: AppHeaderProps) {
  return (
    <header className="no-print sticky top-0 z-20 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1400px] items-center gap-8 px-10">
        <span className="flex items-center gap-2 font-medium">
          <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" className="size-6" />
          Sklad
          <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-normal text-muted-foreground">prototype</span>
        </span>
        <nav aria-label="Sections" className="flex h-full items-stretch gap-1">
          {ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-current={item.id === section ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
              className={cn(
                'relative px-3 text-muted-foreground transition-colors duration-150 ease-snappy hover:text-foreground',
                item.id === section && 'text-foreground',
              )}
            >
              {item.label}
              <span
                aria-hidden
                className={cn(
                  'absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary transition-transform duration-200 ease-snappy',
                  item.id === section ? 'scale-x-100' : 'scale-x-0',
                )}
              />
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
