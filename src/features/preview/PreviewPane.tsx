import { useState } from 'react'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { SAMPLE_INVOICES, type SampleKey } from '@/domain/sampleInvoices'
import type { InvoiceTemplate } from '@/domain/template'
import type { BlockId } from './InvoiceDocument'
import { PagesCanvas, ZOOM_OPTIONS, type Zoom } from './PagesCanvas'

const SAMPLE_OPTIONS = (Object.keys(SAMPLE_INVOICES) as SampleKey[]).map((key) => ({
  value: key,
  label: SAMPLE_INVOICES[key].label,
}))

interface PreviewPaneProps {
  template: InvoiceTemplate
  activeBlock: BlockId | null
  onBlockClick: (block: BlockId) => void
}

/** Editor preview: sample-document switch, zoom and the paginated sheet. */
export function PreviewPane({ template, activeBlock, onBlockClick }: PreviewPaneProps) {
  const [zoom, setZoom] = useState<Zoom>('fit')
  const [sample, setSample] = useState<SampleKey>('short')

  return (
    <div className="flex min-w-0 flex-1 flex-col">
      <div className="no-print flex items-center justify-between gap-4 border-b border-border bg-background px-6 py-2">
        <div className="flex items-center gap-2 text-[13px] text-muted-foreground">
          Sample document
          <SegmentedControl aria-label="Sample document" value={sample} options={SAMPLE_OPTIONS} onChange={setSample} />
        </div>
        <SegmentedControl aria-label="Zoom" value={zoom} options={ZOOM_OPTIONS} onChange={setZoom} />
      </div>
      <PagesCanvas
        template={template}
        invoice={SAMPLE_INVOICES[sample].invoice}
        zoom={zoom}
        activeBlock={activeBlock}
        onBlockClick={onBlockClick}
      />
    </div>
  )
}
