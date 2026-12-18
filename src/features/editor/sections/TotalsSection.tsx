import { Lock, Sigma } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { FitInput } from '@/components/ui/Input'
import { TOTAL_META, type TotalKey } from '@/domain/template'
import type { WidthLimit } from '@/lib/textFit'
import { PRINT_LIMITS } from '../../preview/sheet'
import { GroupLabel, SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

/** Room each caption gets in the 320px totals block, with what is printed after it. */
const LIMIT: Record<TotalKey, WidthLimit> = {
  subtotal: PRINT_LIMITS.subtotalLabel,
  discount: PRINT_LIMITS.totalLabel,
  vat: PRINT_LIMITS.vatLabel,
  shipping: PRINT_LIMITS.totalLabel,
  insurance: PRINT_LIMITS.totalLabel,
  grandTotal: PRINT_LIMITS.grandTotalLabel,
}

/** Requirement 8: any total can be removed except the grand total. */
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
      <GroupLabel>
        Rows under the table and their captions. VAT is printed per rate; the discount row appears only when the
        document has discounts. A hidden row is still counted in the total.
      </GroupLabel>
      <ul className="flex flex-col gap-1">
        {template.totals.map((total) => {
          const meta = TOTAL_META[total.key]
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
                disabled={!total.visible}
                printLimit={LIMIT[total.key]}
                onValueChange={(label) => dispatch({ type: 'renameTotal', key: total.key, label })}
                className="h-8 rounded-lg"
              />
            </li>
          )
        })}
      </ul>
    </SectionShell>
  )
}
