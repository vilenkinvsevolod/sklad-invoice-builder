import { ArrowRightLeft, CalendarClock, Contact, CreditCard, StickyNote, UserRound, Warehouse } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { DateInput } from '@/components/ui/DateInput'
import { Field, FitInput, INLINE_FIELD, Input, Textarea } from '@/components/ui/Input'
import { cn } from '@/lib/cn'
import {
  CONTACT_FIELD_LABEL,
  COUNTERPARTY_FIELD_LABEL,
  PAYMENT_FIELD_DEFAULT_LABEL,
  type ContactField,
  type CounterpartyField,
  type PaymentField,
} from '@/domain/template'
import { addDays, daysBetween, todayIso } from '@/domain/format'
import { PRINT_LIMITS } from '../../preview/sheet'
import { SectionShell } from '../SectionShell'
import type { SectionProps } from './types'

const count = (flags: boolean[]) => `${flags.filter(Boolean).length} of ${flags.length} fields`

/** Requirement 7: seller contact information in the header. */
export function ContactsSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const { fields, visible } = template.contacts
  const keys = Object.keys(CONTACT_FIELD_LABEL) as ContactField[]
  return (
    <SectionShell
      icon={Contact}
      title="Contact information"
      summary={count(keys.map((k) => fields[k]))}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'contacts', visible: v })}
    >
      <div className="grid grid-cols-2 gap-x-4">
        {keys.map((field) => (
          <Checkbox
            key={field}
            label={CONTACT_FIELD_LABEL[field]}
            checked={fields[field]}
            onCheckedChange={(v) => dispatch({ type: 'toggleContactField', field, visible: v })}
          />
        ))}
      </div>
    </SectionShell>
  )
}

/** Requirement 5: counterparty (customer) details. */
export function CounterpartySection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const { fields, visible, label } = template.counterparty
  const keys = Object.keys(COUNTERPARTY_FIELD_LABEL) as CounterpartyField[]
  return (
    <SectionShell
      icon={UserRound}
      title="Counterparty details"
      summary={`Name + ${count(keys.map((k) => fields[k]))}`}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'counterparty', visible: v })}
    >
      <Field label="Block caption" htmlFor="cp-label">
        <FitInput
          id="cp-label"
          value={label}
          placeholder="Customer"
          printLimit={PRINT_LIMITS.counterpartyLabel}
          onValueChange={(v) => dispatch({ type: 'setCounterpartyLabel', label: v })}
        />
      </Field>
      <div className="flex flex-col gap-1">
        <div className="grid grid-cols-2 gap-x-4">
          {keys.map((field) => (
            <Checkbox
              key={field}
              label={COUNTERPARTY_FIELD_LABEL[field]}
              checked={fields[field]}
              onCheckedChange={(v) => dispatch({ type: 'toggleCounterpartyField', field, visible: v })}
            />
          ))}
        </div>
      </div>
    </SectionShell>
  )
}

/** The date the invoice is valid until: the invoice date plus a term in days. */
export function ValiditySection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const { visible, label, days } = template.validity
  const today = todayIso()
  return (
    <SectionShell
      icon={CalendarClock}
      title="Valid until"
      summary={`${days} ${days === 1 ? 'day' : 'days'} after the invoice date`}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'validity', visible: v })}
    >
      <Field label="Caption" htmlFor="val-label">
        <FitInput
          id="val-label"
          value={label}
          placeholder="Valid until"
          printLimit={PRINT_LIMITS.warehouseLabel}
          onValueChange={(v) => dispatch({ type: 'setValidityLabel', label: v })}
        />
      </Field>
      {/* Days and date are two views of one term: either one can be set, the other follows. */}
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field label="Days after issue" htmlFor="val-days">
            <Input
              id="val-days"
              type="number"
              inputMode="numeric"
              min={0}
              max={365}
              step={1}
              value={days}
              onChange={(e) => dispatch({ type: 'setValidityDays', days: e.target.valueAsNumber })}
              className="text-right tabular-nums"
            />
          </Field>
        </div>
        <ArrowRightLeft className="mb-2.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="min-w-0 flex-1">
          <Field label="Date if issued today" htmlFor="val-date">
            <DateInput
              id="val-date"
              value={addDays(today, days)}
              min={today}
              max={addDays(today, 365)}
              onChange={(iso) => dispatch({ type: 'setValidityDays', days: daysBetween(today, iso) })}
            />
          </Field>
        </div>
      </div>
    </SectionShell>
  )
}

/** Requirement 3: warehouse the goods are shipped from. */
export function WarehouseSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const { visible, label, showAddress } = template.warehouse
  return (
    <SectionShell
      icon={Warehouse}
      title="Warehouse"
      summary={showAddress ? 'Name and address' : 'Name'}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'warehouse', visible: v })}
    >
      <Field label="Caption" htmlFor="wh-label">
        <FitInput
          id="wh-label"
          value={label}
          placeholder="Warehouse"
          printLimit={PRINT_LIMITS.warehouseLabel}
          onValueChange={(v) => dispatch({ type: 'setWarehouseLabel', label: v })}
        />
      </Field>
      <Checkbox label="Show warehouse address" checked={showAddress} onCheckedChange={(v) => dispatch({ type: 'toggleWarehouseAddress', visible: v })} />
    </SectionShell>
  )
}

/** Requirement 4: payment (bank) details. */
export function PaymentSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const { visible, title, fields } = template.payment
  const keys = Object.keys(PAYMENT_FIELD_DEFAULT_LABEL) as PaymentField[]
  return (
    <SectionShell
      icon={CreditCard}
      title="Payment details"
      summary={count(keys.map((k) => fields[k].visible))}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'payment', visible: v })}
    >
      <Field label="Block title" htmlFor="pay-title">
        <FitInput
          id="pay-title"
          value={title}
          placeholder="Payment instructions"
          printLimit={PRINT_LIMITS.paymentTitle}
          onValueChange={(v) => dispatch({ type: 'setPaymentTitle', title: v })}
        />
      </Field>
      <div className="flex flex-col gap-1">
        <ul className="flex flex-col gap-1">
          {keys.map((field) => (
            <li key={field} className="flex items-center gap-2">
              <Checkbox
                className="w-6"
                label={<span className="sr-only">Show {PAYMENT_FIELD_DEFAULT_LABEL[field]}</span>}
                checked={fields[field].visible}
                onCheckedChange={(v) => dispatch({ type: 'togglePaymentField', field, visible: v })}
              />
              <FitInput
                aria-label={`Caption of ${PAYMENT_FIELD_DEFAULT_LABEL[field]}`}
                value={fields[field].label}
                placeholder={PAYMENT_FIELD_DEFAULT_LABEL[field]}
                disabled={!fields[field].visible}
                printLimit={PRINT_LIMITS.paymentLabel}
                onValueChange={(v) => dispatch({ type: 'setPaymentFieldLabel', field, label: v })}
                className={cn(INLINE_FIELD, 'h-8 disabled:text-muted-foreground')}
              />
            </li>
          ))}
        </ul>
      </div>
    </SectionShell>
  )
}

/** Free text under the totals, e.g. payment terms. */
export function NoteSection({ template, dispatch, expanded, onExpandedChange }: SectionProps) {
  const { visible, text } = template.note
  return (
    <SectionShell
      icon={StickyNote}
      title="Note"
      summary={text.trim() ? text : 'Empty'}
      expanded={expanded}
      onExpandedChange={onExpandedChange}
      visible={visible}
      onVisibleChange={(v) => dispatch({ type: 'toggleBlock', block: 'note', visible: v })}
    >
      <Field label="Text under the totals" htmlFor="note-text">
        <Textarea id="note-text" value={text} maxLength={300} onChange={(e) => dispatch({ type: 'setNote', text: e.target.value })} />
      </Field>
    </SectionShell>
  )
}
