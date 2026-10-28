import * as Sentry from '@sentry/react'
import { inject } from '@vercel/analytics'

// Error reports (Sentry) and page views (Vercel Web Analytics). Both are off unless the build
// configures them, and neither records the person: no email, no IP, no replay, and URLs
// leave without their query string, fragment, or invitation token. See docs/OPERATIONS.md.

const UUID = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi
const INVITE = /^\/app\/invite\/[^/]+/

/**
 * Strips what a URL can carry about a person or a secret: search text (`q`), return paths,
 * OAuth request ids, signed-file tokens, session fragments, and invitation tokens.
 * `collapseIds` also turns ids into `:id` so page views group by page.
 */
export function scrubUrl(value: string, { collapseIds = false } = {}): string {
  let url: URL
  try { url = new URL(value, 'https://brie.invalid') } catch { return '' }
  if (!['http:', 'https:'].includes(url.protocol)) return ''
  let path = url.pathname.replace(INVITE, '/app/invite/:token')
  // Storage paths include workspace ids, file names, and sometimes contact details.
  path = path.replace(/\/storage\/v1\/object\/[^/]+\/.*/, '/storage/v1/object/:file')
  if (collapseIds) path = path.replace(UUID, ':id')
  return url.origin === 'https://brie.invalid' ? path : `${url.origin}${path}`
}

/** Network drops, expired sessions, and the app's own coded errors are expected, not bugs. */
const EXPECTED = /Failed to fetch|NetworkError|Load failed|network connection was lost|JWT expired|AbortError/i

export function isExpectedFailure(message: string) {
  return EXPECTED.test(message)
}

export function startTelemetry() {
  const dsn = import.meta.env.VITE_SENTRY_DSN
  if (dsn && import.meta.env.PROD) {
    Sentry.init({
      dsn,
      environment: import.meta.env.VITE_VERCEL_ENV || import.meta.env.MODE,
      dataCollection: { userInfo: false, cookies: false, httpHeaders: false, httpBodies: [], urlQueryParams: false },
      ignoreErrors: [EXPECTED],
      // Console arguments and DOM selectors can contain names, emails, or form content.
      integrations: (defaults) => [
        ...defaults.filter((integration) => !['Console', 'Breadcrumbs'].includes(integration.name)),
        Sentry.breadcrumbsIntegration({ dom: false, sentry: false }),
      ],
      beforeSend(event) {
        if (event.request) {
          event.request = { url: event.request.url ? scrubUrl(event.request.url) : undefined, method: event.request.method }
        }
        for (const exception of event.exception?.values ?? []) {
          for (const frame of exception.stacktrace?.frames ?? []) {
            if (frame.filename) frame.filename = scrubUrl(frame.filename)
            if (frame.abs_path) frame.abs_path = scrubUrl(frame.abs_path)
          }
        }
        return event
      },
      beforeBreadcrumb(breadcrumb) {
        if (!['navigation', 'fetch', 'xhr'].includes(breadcrumb.category ?? '')) return null
        const data = breadcrumb.data
        if (data) {
          const safe: Record<string, unknown> = {}
          for (const key of ['url', 'from', 'to'] as const) {
            if (typeof data[key] === 'string') safe[key] = scrubUrl(data[key])
          }
          if (typeof data.status_code === 'number') safe.status_code = data.status_code
          if (typeof data.method === 'string') safe.method = data.method
          breadcrumb.data = safe
        }
        delete breadcrumb.message
        return breadcrumb
      },
    })
  }
  // Vercel exposes VITE_VERCEL_ENV to Vite builds; the script exists only on Vercel deployments.
  if (import.meta.env.PROD && import.meta.env.VITE_VERCEL_ENV) {
    inject({
      mode: 'production',
      beforeSend: (event) => ({ ...event, url: scrubUrl(event.url, { collapseIds: true }) }),
    })
  }
}

/** Reports an unexpected failure. Does nothing when Sentry isn't configured. */
export function reportError(error: unknown, tags?: Record<string, string>) {
  Sentry.captureException(error, tags ? { tags } : undefined)
}

/** Ties reports to an account id (never the email) so one person's repeated crash counts once. */
export function identifyUser(userId: string | null) {
  Sentry.setUser(userId ? { id: userId } : null)
}
