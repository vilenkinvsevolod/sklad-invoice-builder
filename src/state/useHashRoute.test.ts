import { describe, expect, it } from 'vitest'
import { parseHash, routeToHash, type Route } from './useHashRoute'

describe('hash routes', () => {
  it('opens the documents list by default', () => {
    expect(parseHash('')).toEqual({ name: 'documents' })
    expect(parseHash('#/')).toEqual({ name: 'documents' })
    expect(parseHash('#/unknown')).toEqual({ name: 'documents' })
  })

  it('round-trips every route', () => {
    const routes: Route[] = [
      { name: 'documents' },
      { name: 'templates' },
      { name: 'new' },
      { name: 'new', from: 'documents' },
      { name: 'editor', templateId: 'a b/c' },
      { name: 'editor', templateId: 'abc', from: 'documents' },
    ]
    for (const route of routes) expect(parseHash(routeToHash(route))).toEqual(route)
  })
})
