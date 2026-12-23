import { useEffect, useState } from 'react'

function normalizePath(raw) {
  const withoutHash = (raw || '').replace(/^#/, '')
  const pathOnly = withoutHash.split('?')[0] || '/'
  if (pathOnly.length > 1 && pathOnly.endsWith('/')) {
    return pathOnly.slice(0, -1)
  }
  return pathOnly.startsWith('/') ? pathOnly : `/${pathOnly}`
}

export function useHashRoute() {
  const [route, setRoute] = useState(() => normalizePath(window.location.hash))

  useEffect(() => {
    if (!window.location.hash) {
      window.location.hash = '/'
    }

    const syncRoute = () => setRoute(normalizePath(window.location.hash))
    window.addEventListener('hashchange', syncRoute)
    return () => window.removeEventListener('hashchange', syncRoute)
  }, [])

  return route
}
