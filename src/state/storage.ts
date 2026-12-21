import { TEMPLATE_VERSION, TOTAL_META, createDefaultTemplate, createFullTemplate, type InvoiceTemplate } from '@/domain/template'
import { normalizeColumns, normalizeTotals } from '@/domain/templateReducer'

/**
 * Prototype persistence: templates live in localStorage of the viewer's browser.
 * In the product this module is replaced by API calls; nothing else depends on it.
 */

const STORAGE_KEY = 'sklad.invoice-templates'
/** Fixed id, so the template is added once to data saved by older versions. */
const FULL_TEMPLATE_ID = 'seed-full-of-fields'

export interface StoredState {
  templates: InvoiceTemplate[]
}

export function createSeedTemplates(): InvoiceTemplate[] {
  return [
    createDefaultTemplate({ name: 'Standard invoice', isDefault: true }),
    createDefaultTemplate({
      name: 'Compact, no bank details',
      logo: { visible: false },
      payment: { ...createDefaultTemplate().payment, visible: false },
      warehouse: { visible: true, label: 'Shipped from', showAddress: false },
    }),
    createFullTemplate({ id: FULL_TEMPLATE_ID }),
  ]
}

function isTemplate(value: unknown): value is InvoiceTemplate {
  if (!value || typeof value !== 'object') return false
  const t = value as Partial<InvoiceTemplate>
  return typeof t.id === 'string' && typeof t.name === 'string' && Array.isArray(t.columns) && Array.isArray(t.totals)
}

/**
 * Upgrades a template saved by an older version of the prototype.
 * v1 → v2: product names on one line and VAT as a rate — the behaviour v1 had.
 * v2 → v3: the logo comes from the organization (no uploaded image), "Unit" column removed,
 * "Valid until" row and "VAT on services" total added.
 * v3 → v4: hidden columns move from the end of the list to their natural place (the editor shows all columns in one list).
 * v4 → v5: fixed "Shipping costs" and "Insurance" rows become one "Services" row — the document's services list.
 * Any missing field falls back to the default, so partial data never crashes the form.
 */
function migrate(template: InvoiceTemplate): InvoiceTemplate {
  const defaults = createDefaultTemplate()
  const before = (template as Partial<InvoiceTemplate>).version ?? 1
  const merged = { ...defaults, ...template, logo: { visible: template.logo?.visible ?? true }, version: TEMPLATE_VERSION as typeof TEMPLATE_VERSION }
  if (before < 5) merged.totals = servicesFromExtras(merged.totals)
  return normalizeTotals(normalizeColumns(merged, before < 4))
}

/** v4 had two fixed rows; the "Services" row takes the place of "Shipping costs" and is shown if either was. */
function servicesFromExtras(totals: InvoiceTemplate['totals']): InvoiceTemplate['totals'] {
  const legacy = totals as { key: string; label: string; visible: boolean }[]
  const shown = legacy.some((t) => (t.key === 'shipping' || t.key === 'insurance') && t.visible)
  const at = legacy.findIndex((t) => t.key === 'shipping' || t.key === 'insurance')
  const rest = legacy.filter((t) => t.key !== 'shipping' && t.key !== 'insurance') as InvoiceTemplate['totals']
  if (at === -1 || rest.some((t) => t.key === 'services')) return rest
  const services = { key: 'services' as const, label: TOTAL_META.services.defaultLabel, visible: shown }
  return [...rest.slice(0, at), services, ...rest.slice(at)]
}

/** Data saved before v2 gets the "Full of fields invoice" template that came with v2. */
function addNewSeeds(stored: unknown[], templates: InvoiceTemplate[]): InvoiceTemplate[] {
  const fromV1 = stored.some((t) => ((t as Partial<InvoiceTemplate>).version ?? 1) < 2)
  if (!fromV1 || templates.some((t) => t.id === FULL_TEMPLATE_ID)) return templates
  return [...templates, createFullTemplate({ id: FULL_TEMPLATE_ID })]
}

export function loadState(): StoredState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { templates: createSeedTemplates() }
    const parsed: unknown = JSON.parse(raw)
    const list = (parsed as Partial<StoredState>)?.templates
    const stored = Array.isArray(list) ? list.filter(isTemplate) : []
    const templates = addNewSeeds(stored, stored.map(migrate))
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
