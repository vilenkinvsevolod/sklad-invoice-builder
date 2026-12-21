import { Lock, Sigma } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { FitInput } from '@/components/ui/Input'
import { SegmentedControl } from '@/components/ui/SegmentedControl'
import { TOTAL_META, type ServicesDisplay, type TotalKey } from '@/domain/template'
import type { WidthLimit } from '@/lib/textFit'
import { PRINT_LIMITS } from '../../preview/sheet'
import { GroupLabel, SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

/** Room each caption gets in the 320px totals block, with what is printed after it. */
const LIMIT: Record<TotalKey, WidthLimit> = {
  subtotal: PRINT_LIMITS.subtotalLabel,
  discount: PRINT_LIMITS.totalLabel,
  vat: PRINT_LIMITS.vatLabel,
  services: PRINT_LIMITS.totalLabel,
  servicesVat: PRINT_LIMITS.vatLabel,
  grandTotal: PRINT_LIMITS.grandTotalLabel,
}

const SERVICES_DISPLAY_OPTIONS: readonly { value: ServicesDisplay; label: string }[] = [
  { value: 'itemized', label: 'Each service' },
  { value: 'single', label: 'One row' },
]

/**
 * Requirement 8: any total can be removed except the grand total.
 * Services come from the document's "Services" table with amounts from the backend:
 * each is printed under its own name, or all of them in one row under the caption.
 */
export function TotalsSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const shown = template.totals.filter((t) => t.visible).length
  return (
    <SectionShell
      icon={Sigma}
      title="Totals"
      summary={`${shown} of ${template.totals.length} rows`}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
    >
      <ul className="flex flex-col gap-1">
        {template.totals.map((total) => {
          const meta = TOTAL_META[total.key]
          // Each service is printed under its own name, so the caption is only used for one row.
          const namedByDocument = total.key === 'services' && template.servicesDisplay === 'itemized'
          return (
            <li key={total.key} className="flex items-center gap-2" title={meta.hint}>
              {meta.locked ? (
                <span className="flex w-6 justify-center text-muted-foreground" title="The total is always printed">
                  <Lock className="size-4" aria-label="Always shown" />
                </span>
              ) : (
                <Checkbox
                  className="w-6"
                  label={<span className="sr-only">Show {meta.defaultLabel}</span>}
                  checked={total.visible}
                  onCheckedChange={(v) => dispatch({ type: 'toggleTotal', key: total.key, visible: v })}
                />
              )}
              <FitInput
                aria-label={`Caption of ${meta.defaultLabel}`}
                value={total.label}
                placeholder={meta.defaultLabel}
                disabled={!total.visible || namedByDocument}
                title={namedByDocument ? 'Each service is printed under its name from the document' : undefined}
                printLimit={LIMIT[total.key]}
                onValueChange={(label) => dispatch({ type: 'renameTotal', key: total.key, label })}
                className="h-8 rounded-lg"
              />
            </li>
          )
        })}
      </ul>

      <div className="flex flex-col gap-1">
        <GroupLabel>Services</GroupLabel>
        <SegmentedControl
          fullWidth
          aria-label="Services in the totals"
          value={template.servicesDisplay}
          options={SERVICES_DISPLAY_OPTIONS}
          onChange={(value) => dispatch({ type: 'setServicesDisplay', value })}
        />
      </div>
    </SectionShell>
  )
}
