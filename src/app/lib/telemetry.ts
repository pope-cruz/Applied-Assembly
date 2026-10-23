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
  let path = url.pathname.replace(INVITE, '/app/invite/:token')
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
      beforeSend(event) {
        if (event.request?.url) event.request.url = scrubUrl(event.request.url)
        if (event.request) {
          delete event.request.query_string
          delete event.request.cookies
          if (event.request.headers) delete event.request.headers.Referer
        }
        return event
      },
      beforeBreadcrumb(breadcrumb) {
        const data = breadcrumb.data
        if (data) {
          for (const key of ['url', 'from', 'to'] as const) {
            if (typeof data[key] === 'string') data[key] = scrubUrl(data[key])
          }
        }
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
