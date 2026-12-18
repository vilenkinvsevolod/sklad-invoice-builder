import { useLayoutEffect, useRef, useState } from 'react'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SAMPLE_INVOICES, type SampleKey } from '@/domain/sampleInvoices'
import type { InvoiceTemplate } from '@/domain/template'
import { InvoiceDocument, type BlockId } from './InvoiceDocument'

const SHEET_WIDTH = 794
const PADDING = 48

type Zoom = 'fit' | '0.75' | '1'
const ZOOM_OPTIONS = [
  { value: 'fit', label: 'Fit' },
  { value: '0.75', label: '75%' },
  { value: '1', label: '100%' },
] as const satisfies readonly { value: Zoom; label: string }[]

const SAMPLE_OPTIONS = (Object.keys(SAMPLE_INVOICES) as SampleKey[]).map((key) => ({
  value: key,
  label: SAMPLE_INVOICES[key].label,
}))

interface PreviewPaneProps {
  template: InvoiceTemplate
  activeBlock: BlockId | null
  onBlockClick: (block: BlockId) => void
}

/** Grey canvas with the A4 sheet, zoom and sample-document switch. */
export function PreviewPane({ template, activeBlock, onBlockClick }: PreviewPaneProps) {
  const paneRef = useRef<HTMLDivElement>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const [zoom, setZoom] = useState<Zoom>('fit')
  const [sample, setSample] = useState<SampleKey>('short')
  const [paneWidth, setPaneWidth] = useState(SHEET_WIDTH + PADDING * 2)
  const [sheetHeight, setSheetHeight] = useState(1123)

  useLayoutEffect(() => {
    const pane = paneRef.current
    const sheet = sheetRef.current
    if (!pane || !sheet) return
    const observer = new ResizeObserver(() => {
      setPaneWidth(pane.clientWidth)
      setSheetHeight(sheet.offsetHeight)
    })
    observer.observe(pane)
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [])

  const scale = zoom === 'fit' ? Math.min(1, (paneWidth - PADDING * 2) / SHEET_WIDTH) : Number(zoom)

  return (
    <div className="flex min-w-0 flex-1 flex-col bg-muted">
      <div className="no-print flex items-center justify-between gap-4 border-b border-border bg-background px-6 py-2">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Sample document
          <SegmentedControl aria-label="Sample document" value={sample} options={SAMPLE_OPTIONS} onChange={setSample} />
        </div>
        <SegmentedControl aria-label="Zoom" value={zoom} options={ZOOM_OPTIONS} onChange={setZoom} />
      </div>

      <div ref={paneRef} className="print-root flex-1 overflow-auto p-12">
        {/* The wrapper takes the scaled size so scrollbars match what is visible. */}
        <div
          className="print-scale mx-auto"
          style={{ width: SHEET_WIDTH * scale, height: sheetHeight * scale }}
        >
          <div ref={sheetRef} className="print-scale origin-top-left" style={{ transform: `scale(${scale})`, width: SHEET_WIDTH }}>
            <InvoiceDocument
              template={template}
              invoice={SAMPLE_INVOICES[sample].invoice}
              activeBlock={activeBlock}
              onBlockClick={onBlockClick}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
