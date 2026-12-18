import { Contact, CreditCard, StickyNote, UserRound, Warehouse } from 'lucide-react'
import { Checkbox } from '@/components/ui/Checkbox'
import { Field, FitInput, Textarea } from '@/components/ui/Input'
import {
  CONTACT_FIELD_LABEL,
  COUNTERPARTY_FIELD_LABEL,
  PAYMENT_FIELD_DEFAULT_LABEL,
  type ContactField,
  type CounterpartyField,
  type PaymentField,
} from '@/domain/template'
import { PRINT_LIMITS } from '../../preview/sheet'
import { GroupLabel, SectionShell } from '../SectionShell'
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
      <GroupLabel>Your organization's contacts in the header. Values come from the organization settings.</GroupLabel>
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
        <GroupLabel>The name is always shown. Empty fields are skipped automatically.</GroupLabel>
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
        <GroupLabel>Fields and their captions on the invoice</GroupLabel>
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
                className="h-8 rounded-lg"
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
