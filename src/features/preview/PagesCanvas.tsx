import { useLayoutEffect, useRef, useState } from 'react'
import type { Invoice } from '@/domain/invoice'
import type { InvoiceTemplate } from '@/domain/template'
import { cn } from '@/lib/cn'
import { InvoicePages, type BlockId } from './InvoiceDocument'
import { SHEET } from './sheet'

export type Zoom = 'fit' | '0.75' | '1'

export const ZOOM_OPTIONS = [
  { value: 'fit', label: 'Fit' },
  { value: '0.75', label: '75%' },
  { value: '1', label: '100%' },
] as const satisfies readonly { value: Zoom; label: string }[]

const PADDING = 48
const PAGE_GAP = 24

interface PagesCanvasProps {
  template: InvoiceTemplate
  invoice: Invoice
  zoom: Zoom
  activeBlock?: BlockId | null
  onBlockClick?: (block: BlockId) => void
  className?: string
}

/** Grey canvas with the invoice's A4 pages stacked and scaled. Printing shows the pages only. */
export function PagesCanvas({ template, invoice, zoom, activeBlock, onBlockClick, className }: PagesCanvasProps) {
  const paneRef = useRef<HTMLDivElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const [paneWidth, setPaneWidth] = useState<number>(SHEET.width + PADDING * 2)
  const [stackHeight, setStackHeight] = useState<number>(SHEET.height)

  useLayoutEffect(() => {
    const pane = paneRef.current
    const stack = stackRef.current
    if (!pane || !stack) return
    const observer = new ResizeObserver(() => {
      setPaneWidth(pane.clientWidth)
      setStackHeight(stack.offsetHeight)
    })
    observer.observe(pane)
    observer.observe(stack)
    return () => observer.disconnect()
  }, [])

  const scale = zoom === 'fit' ? Math.min(1, (paneWidth - PADDING * 2) / SHEET.width) : Number(zoom)

  return (
    <div ref={paneRef} className={cn('print-root min-h-0 flex-1 overflow-auto bg-muted p-12', className)}>
      {/* The wrapper takes the scaled size so the scrollbars match what is visible. */}
      <div className="print-scale mx-auto" style={{ width: SHEET.width * scale, height: stackHeight * scale }}>
        <div
          ref={stackRef}
          className="print-scale print-stack relative flex origin-top-left flex-col"
          style={{ transform: `scale(${scale})`, width: SHEET.width, gap: PAGE_GAP }}
        >
          <InvoicePages template={template} invoice={invoice} activeBlock={activeBlock} onBlockClick={onBlockClick} />
        </div>
      </div>
    </div>
  )
}
