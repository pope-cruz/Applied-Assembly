import { useEffect } from 'react'
import { isRouteErrorResponse, useRouteError } from 'react-router-dom'
import { isStaleAssetError, reloadForNewBuild } from './lib/staleAssets'
import { reportError } from './lib/telemetry'
import { useDarkTheme } from './lib/theme'

/** Shown when a page fails to render or its code can't load. Replaces React Router's developer screen. */
export function RouteError() {
  const error = useRouteError()
  const dark = useDarkTheme()
  const stale = isStaleAssetError(error)

  useEffect(() => {
    if (stale) reloadForNewBuild()
    else if (!isRouteErrorResponse(error)) reportError(error, { boundary: 'route' })
  }, [error, stale])

  return (
    <div className={dark ? 'brie-app dark' : 'brie-app'}>
      <div className="app-page">
        <h1 className="app-h1">{stale ? 'Applied Assembly was updated' : 'Something went wrong'}</h1>
        <p className="app-lede" role="alert">
          {stale
            ? 'Reload to get the latest version. Everything you saved is still there.'
            : 'This page couldn’t load. Reload to try again. Everything you saved is still there.'}
        </p>
        <div className="app-toolbar">
          <button type="button" className="app-btn app-btn-primary" onClick={() => window.location.reload()}>Reload</button>
          <a className="app-btn app-btn-secondary" href="/app">Go to events</a>
        </div>
      </div>
    </div>
  )
}

/** Holds the app's place while its code loads after the landing page. */
export function AppLoading() {
  const dark = useDarkTheme()
  return (
    <div className={dark ? 'brie-app dark' : 'brie-app'}>
      <div className="app-entry"><p role="status">Loading…</p></div>
    </div>
  )
}
