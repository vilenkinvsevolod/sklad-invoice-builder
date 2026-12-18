import { Lock, Sigma } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { Input } from '@/components/ui/Input'
import { TOTAL_META } from '@/domain/template'
import { GroupLabel, SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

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
              <Input
                aria-label={`Caption of ${meta.defaultLabel}`}
                value={total.label}
                placeholder={meta.defaultLabel}
                disabled={!total.visible}
                onChange={(e) => dispatch({ type: 'renameTotal', key: total.key, label: e.target.value })}
                className="h-8 rounded-lg"
              />
            </li>
          )
        })}
      </ul>
    </SectionShell>
  )
}
