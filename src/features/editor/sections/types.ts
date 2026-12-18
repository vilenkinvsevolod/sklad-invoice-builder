import type { Dispatch } from 'react'
import type { InvoiceTemplate } from '@/domain/template'
import type { TemplateAction } from '@/domain/templateReducer'

export interface SectionProps {
  template: InvoiceTemplate
  dispatch: Dispatch<TemplateAction>
  expanded: boolean
  onExpandedChange: (expanded: boolean) => void
}
