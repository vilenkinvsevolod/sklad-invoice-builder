import { useCallback, useEffect, useState } from 'react'

/**
 * Minimal hash router. Hash routing works on GitHub Pages without a 404 fallback
 * and keeps deep links shareable: #/templates/<id>.
 */
export type Route = { name: 'list' } | { name: 'editor'; templateId: string } | { name: 'new' }

export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '')
  const [section, id] = path.split('/')
  if (section === 'templates' && id === 'new') return { name: 'new' }
  if (section === 'templates' && id) return { name: 'editor', templateId: decodeURIComponent(id) }
  return { name: 'list' }
}

export function routeToHash(route: Route): string {
  switch (route.name) {
    case 'list':
      return '#/'
    case 'new':
      return '#/templates/new'
    case 'editor':
      return `#/templates/${encodeURIComponent(route.templateId)}`
  }
}

export function useHashRoute() {
  const [route, setRoute] = useState<Route>(() => parseHash(window.location.hash))

  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])

  const navigate = useCallback((next: Route, options: { replace?: boolean } = {}) => {
    const hash = routeToHash(next)
    if (options.replace) window.history.replaceState(null, '', hash)
    else window.history.pushState(null, '', hash)
    setRoute(next)
  }, [])

  return { route, navigate }
}
