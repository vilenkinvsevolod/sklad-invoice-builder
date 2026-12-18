import {
  COLUMN_META,
  TOTAL_META,
  createDefaultTemplate,
  type ColumnKey,
  type ContactField,
  type CounterpartyField,
  type InvoiceTemplate,
  type PaymentField,
  type TotalKey,
  type VatDisplay,
} from './template'

/** Blocks that can be switched on and off as a whole. */
export type ToggleableBlock = 'logo' | 'contacts' | 'counterparty' | 'warehouse' | 'validity' | 'payment' | 'note'

export type TemplateAction =
  | { type: 'rename'; name: string }
  | { type: 'setTitle'; title: string }
  | { type: 'toggleBlock'; block: ToggleableBlock; visible: boolean }
  | { type: 'toggleContactField'; field: ContactField; visible: boolean }
  | { type: 'toggleCounterpartyField'; field: CounterpartyField; visible: boolean }
  | { type: 'setCounterpartyLabel'; label: string }
  | { type: 'setWarehouseLabel'; label: string }
  | { type: 'toggleWarehouseAddress'; visible: boolean }
  | { type: 'setValidityLabel'; label: string }
  | { type: 'setValidityDays'; days: number }
  | { type: 'setPaymentTitle'; title: string }
  | { type: 'togglePaymentField'; field: PaymentField; visible: boolean }
  | { type: 'setPaymentFieldLabel'; field: PaymentField; label: string }
  | { type: 'renameColumn'; key: ColumnKey; label: string }
  | { type: 'toggleColumn'; key: ColumnKey; visible: boolean }
  | { type: 'moveColumn'; key: ColumnKey; toIndex: number }
  | { type: 'resetColumns' }
  | { type: 'setFullProductNames'; value: boolean }
  | { type: 'setVatDisplay'; value: VatDisplay }
  | { type: 'renameTotal'; key: TotalKey; label: string }
  | { type: 'toggleTotal'; key: TotalKey; visible: boolean }
  | { type: 'setNote'; text: string }
  | { type: 'replace'; template: InvoiceTemplate }

export function templateReducer(state: InvoiceTemplate, action: TemplateAction): InvoiceTemplate {
  switch (action.type) {
    case 'rename':
      return { ...state, name: action.name }

    case 'setTitle':
      return { ...state, title: action.title }

    case 'toggleBlock':
      return { ...state, [action.block]: { ...state[action.block], visible: action.visible } }

    case 'toggleContactField':
      return {
        ...state,
        contacts: { ...state.contacts, fields: { ...state.contacts.fields, [action.field]: action.visible } },
      }

    case 'toggleCounterpartyField':
      return {
        ...state,
        counterparty: {
          ...state.counterparty,
          fields: { ...state.counterparty.fields, [action.field]: action.visible },
        },
      }

    case 'setCounterpartyLabel':
      return { ...state, counterparty: { ...state.counterparty, label: action.label } }

    case 'setWarehouseLabel':
      return { ...state, warehouse: { ...state.warehouse, label: action.label } }

    case 'toggleWarehouseAddress':
      return { ...state, warehouse: { ...state.warehouse, showAddress: action.visible } }

    case 'setValidityLabel':
      return { ...state, validity: { ...state.validity, label: action.label } }

    case 'setValidityDays':
      return { ...state, validity: { ...state.validity, days: clampDays(action.days) } }

    case 'setPaymentTitle':
      return { ...state, payment: { ...state.payment, title: action.title } }

    case 'togglePaymentField':
    case 'setPaymentFieldLabel': {
      const current = state.payment.fields[action.field]
      const next =
        action.type === 'togglePaymentField' ? { ...current, visible: action.visible } : { ...current, label: action.label }
      return { ...state, payment: { ...state.payment, fields: { ...state.payment.fields, [action.field]: next } } }
    }

    case 'renameColumn':
      return {
        ...state,
        columns: state.columns.map((c) => (c.key === action.key ? { ...c, label: action.label } : c)),
      }

    case 'toggleColumn': {
      // A table with no columns is meaningless: keep at least one visible.
      if (!action.visible && state.columns.filter((c) => c.visible).length <= 1) return state
      const column = state.columns.find((c) => c.key === action.key)
      if (!column) return state
      if (!action.visible) return { ...state, columns: state.columns.map((c) => (c.key === action.key ? { ...c, visible: false } : c)) }
      // A column that is added back goes right after its natural neighbour on the left,
      // e.g. "VAT amount" lands after "VAT" (and so before "Total" in the default order).
      const order = Object.keys(COLUMN_META) as ColumnKey[]
      const rank = order.indexOf(action.key)
      const rest = state.columns.filter((c) => c.key !== action.key)
      const anchor = rest.reduce((best, c, i) => {
        if (!c.visible || order.indexOf(c.key) > rank) return best
        const bestKey = best === -1 ? undefined : rest[best]?.key
        return bestKey === undefined || order.indexOf(c.key) > order.indexOf(bestKey) ? i : best
      }, -1)
      const columns = [...rest]
      columns.splice(anchor + 1, 0, { ...column, visible: true })
      return { ...state, columns }
    }

    case 'moveColumn': {
      const from = state.columns.findIndex((c) => c.key === action.key)
      if (from === -1 || from === action.toIndex) return state
      const columns = [...state.columns]
      const [moved] = columns.splice(from, 1)
      if (!moved) return state
      columns.splice(Math.max(0, Math.min(action.toIndex, columns.length)), 0, moved)
      return { ...state, columns }
    }

    case 'resetColumns':
      return { ...state, columns: createDefaultTemplate().columns }

    case 'setFullProductNames':
      return { ...state, fullProductNames: action.value }

    case 'setVatDisplay':
      return { ...state, vatDisplay: action.value }

    case 'renameTotal':
      return { ...state, totals: state.totals.map((t) => (t.key === action.key ? { ...t, label: action.label } : t)) }

    case 'toggleTotal':
      // The grand total can never be hidden (requirement 8).
      if (TOTAL_META[action.key].locked) return state
      return {
        ...state,
        totals: state.totals.map((t) => (t.key === action.key ? { ...t, visible: action.visible } : t)),
      }

    case 'setNote':
      return { ...state, note: { ...state.note, text: action.text } }

    case 'replace':
      return action.template
  }
}

/** A validity term between 0 and 365 whole days. */
export const clampDays = (days: number): number => (Number.isFinite(days) ? Math.min(365, Math.max(0, Math.round(days))) : 0)

/** Keeps known totals only and adds totals that appeared in newer versions, hidden, before the grand total. */
export function normalizeTotals(template: InvoiceTemplate): InvoiceTemplate {
  const known = template.totals.filter((t) => t.key in TOTAL_META)
  const missing = (Object.keys(TOTAL_META) as TotalKey[])
    .filter((key) => !known.some((t) => t.key === key))
    .map((key) => ({ key, label: TOTAL_META[key].defaultLabel, visible: false }))
  const grand = known.findIndex((t) => t.key === 'grandTotal')
  const totals = [...known]
  totals.splice(grand === -1 ? totals.length : grand, 0, ...missing)
  return { ...template, totals }
}

/** Keeps known columns only and appends columns added in newer versions of the app. */
export function normalizeColumns(template: InvoiceTemplate): InvoiceTemplate {
  const known = template.columns.filter((c) => c.key in COLUMN_META)
  const missing = (Object.keys(COLUMN_META) as ColumnKey[])
    .filter((key) => !known.some((c) => c.key === key))
    .map((key) => ({ key, label: COLUMN_META[key].defaultLabel, visible: false }))
  return { ...template, columns: [...known, ...missing] }
}
