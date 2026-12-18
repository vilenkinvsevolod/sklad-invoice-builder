import { beforeEach, describe, expect, it } from 'vitest'
import { createDefaultTemplate } from '@/domain/template'
import { loadState } from './storage'

const KEY = 'sklad.invoice-templates'

describe('storage', () => {
  beforeEach(() => localStorage.clear())

  it('seeds the standard, compact and full templates', () => {
    const names = loadState().templates.map((t) => t.name)
    expect(names).toEqual(['Standard invoice', 'Compact, no bank details', 'Full of fields invoice'])
  })

  it('upgrades v1 templates and adds the full template once', () => {
    const { fullProductNames: _f, vatDisplay: _v, ...v1 } = createDefaultTemplate({ name: 'Mine' })
    localStorage.setItem(KEY, JSON.stringify({ templates: [{ ...v1, version: 1 }] }))

    const first = loadState().templates
    expect(first.map((t) => t.name)).toEqual(['Mine', 'Full of fields invoice'])
    expect(first[0]).toMatchObject({ version: 2, fullProductNames: false, vatDisplay: 'rate' })

    localStorage.setItem(KEY, JSON.stringify({ templates: first }))
    expect(loadState().templates).toHaveLength(2)
  })
})
