import { TEMPLATE_VERSION, createDefaultTemplate, type InvoiceTemplate } from '@/domain/template'
import { normalizeColumns } from '@/domain/templateReducer'

/**
 * Prototype persistence: templates live in localStorage of the viewer's browser.
 * In the product this module is replaced by API calls; nothing else depends on it.
 */

const STORAGE_KEY = 'sklad.invoice-templates'

export interface StoredState {
  templates: InvoiceTemplate[]
}

export function createSeedTemplates(): InvoiceTemplate[] {
  return [
    createDefaultTemplate({ name: 'Standard invoice', isDefault: true }),
    createDefaultTemplate({
      name: 'Compact, no bank details',
      logo: { visible: false, src: null },
      payment: { ...createDefaultTemplate().payment, visible: false },
      warehouse: { visible: true, label: 'Shipped from', showAddress: false },
    }),
  ]
}

function isTemplate(value: unknown): value is InvoiceTemplate {
  if (!value || typeof value !== 'object') return false
  const t = value as Partial<InvoiceTemplate>
  return typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.columns) && Array.isArray(t.totals)
}

/** Upgrades templates saved by older versions of the prototype. */
function migrate(template: InvoiceTemplate): InvoiceTemplate {
  // v1 is the first version: fill gaps with defaults so partial data never crashes the form.
  const defaults = createDefaultTemplate()
  return normalizeColumns({ ...defaults, ...template, version: TEMPLATE_VERSION })
}

export function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { templates: createSeedTemplates() }
    const parsed: unknown = JSON.parse(raw)
    const list = (parsed as Partial<StoredState>)?.templates
    const templates = Array.isArray(list) ? list.filter(isTemplate).map(migrate) : []
    return { templates: templates.length ? templates : createSeedTemplates() }
  } catch {
    // Storage can be unavailable (private mode) or hold broken JSON — start clean.
    return { templates: createSeedTemplates() }
  }
}

export function saveState(state: StoredState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota exceeded (large logos) or storage disabled: the session keeps working in memory.
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(STORAGE_KEY)
  } catch {
    /* ignore */
  }
}
