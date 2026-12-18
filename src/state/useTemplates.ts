import { useCallback, useEffect, useState } from 'react'
import { createId, type InvoiceTemplate } from '@/domain/template'
import { clearState, createSeedTemplates, loadState, saveState } from './storage'

/** Collection of saved templates (the list page) with persistence. */
export function useTemplates() {
  const [templates, setTemplates] = useState<InvoiceTemplate[]>(() => loadState().templates)

  useEffect(() => saveState({ templates }), [templates])

  const save = useCallback((template: InvoiceTemplate) => {
    const saved = { ...template, updatedAt: new Date().toISOString() }
    setTemplates((list) => {
      const exists = list.some((t) => t.id === saved.id)
      return exists ? list.map((t) => (t.id === saved.id ? saved : t)) : [...list, saved]
    })
    return saved
  }, [])

  const duplicate = useCallback((id: string) => {
    const copyId = createId()
    setTemplates((list) => {
      const source = list.find((t) => t.id === id)
      if (!source) return list
      const copy: InvoiceTemplate = {
        ...structuredClone(source),
        id: copyId,
        name: `${source.name} (copy)`,
        isDefault: false,
        updatedAt: new Date().toISOString(),
      }
      return [...list, copy]
    })
    return copyId
  }, [])

  const remove = useCallback((id: string) => {
    setTemplates((list) => {
      if (list.length <= 1) return list
      const removed = list.find((t) => t.id === id)
      const rest = list.filter((t) => t.id !== id)
      // There is always exactly one default template.
      if (removed?.isDefault && rest[0]) rest[0] = { ...rest[0], isDefault: true }
      return rest
    })
  }, [])

  const makeDefault = useCallback((id: string) => {
    setTemplates((list) => list.map((t) => ({ ...t, isDefault: t.id === id })))
  }, [])

  const resetAll = useCallback(() => {
    clearState()
    setTemplates(createSeedTemplates())
  }, [])

  return { templates, save, duplicate, remove, makeDefault, resetAll }
}
