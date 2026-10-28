// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import * as Sentry from '@sentry/react'
import { isExpectedFailure, scrubUrl, startTelemetry } from '../../src/app/lib/telemetry'
import { isStaleAssetError, reloadForNewBuild } from '../../src/app/lib/staleAssets'

vi.mock('@sentry/react', () => ({ init: vi.fn(), breadcrumbsIntegration: vi.fn(() => ({ name: 'Breadcrumbs' })) }))

describe('production reporting privacy', () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks() })

  function options() {
    vi.stubEnv('PROD', true)
    vi.stubEnv('VITE_SENTRY_DSN', 'https://public@example.test/1')
    startTelemetry()
    return vi.mocked(Sentry.init).mock.calls[0][0]!
  }

  it('removes request payloads and secret-bearing stack URLs', () => {
    const event = {
      request: { url: 'https://app.test/app/invite/secret?email=sam@example.test', headers: { authorization: 'secret' }, cookies: 'session', data: 'private body' },
      exception: { values: [{ stacktrace: { frames: [{ filename: 'https://app.test/app?token=secret', abs_path: 'https://app.test/main.js#secret' }] } }] },
    }
    const result = options().beforeSend!(event, {})
    expect(result).toEqual({
      request: { url: 'https://app.test/app/invite/:token', method: undefined },
      exception: { values: [{ stacktrace: { frames: [{ filename: 'https://app.test/app', abs_path: 'https://app.test/main.js' }] } }] },
    })
  })

  it('drops console and DOM breadcrumbs and keeps only safe network fields', () => {
    const filter = options().beforeBreadcrumb!
    expect(filter({ category: 'console', message: 'sam@example.test' }, {})).toBeNull()
    expect(filter({ category: 'ui.click', message: 'private input' }, {})).toBeNull()
    expect(filter({ category: 'fetch', message: 'private', data: { url: '/app?secret=token', method: 'POST', status_code: 500, body: 'private' } }, {}))
      .toEqual({ category: 'fetch', data: { url: '/app', method: 'POST', status_code: 500 } })
  })
})

describe('telemetry URLs', () => {
  it.each([
    ['https://brie.pope.dev/app/invite/abc123secret', 'https://brie.pope.dev/app/invite/:token'],
    ['/app/invite/abc123secret?x=1', '/app/invite/:token'],
    ['/app/w/ws/people?q=Sam%20Rivera&page=2', '/app/w/ws/people'],
    ['/app/sign-in?return=%2Fapp%2Finvite%2Fsecret', '/app/sign-in'],
    ['/app/connect-assistant?authorization_id=req-1', '/app/connect-assistant'],
    ['https://x.supabase.co/storage/v1/object/sign/event-files/sam@example.test.pdf?token=signed', 'https://x.supabase.co/storage/v1/object/:file'],
    ['javascript:alert(1)', ''],
    ['/app#access_token=t&refresh_token=r', '/app'],
  ])('scrubs %s', (url, expected) => expect(scrubUrl(url)).toBe(expected))

  it('groups page views by page when asked', () => {
    expect(scrubUrl('https://brie.pope.dev/app/w/1b4e28ba-2fa1-41d2-883f-0016d3cca427/events/6ec0bd7f-11c0-43da-975e-2a8ad9ebae0b#day-of', { collapseIds: true }))
      .toBe('https://brie.pope.dev/app/w/:id/events/:id')
  })

  it('treats dropped connections as expected, not as bugs', () => {
    expect(isExpectedFailure('TypeError: Failed to fetch (x.supabase.co)')).toBe(true)
    expect(isExpectedFailure('Load failed')).toBe(true)
    expect(isExpectedFailure('function public.save_task does not exist')).toBe(false)
  })
})

describe('stale builds', () => {
  const reload = vi.fn()
  beforeEach(() => {
    sessionStorage.clear()
    reload.mockReset()
    vi.stubGlobal('location', { ...window.location, reload })
  })
  afterEach(() => vi.unstubAllGlobals())

  it('recognizes chunks that no longer exist in each browser', () => {
    expect(isStaleAssetError(new TypeError('Failed to fetch dynamically imported module: https://x/assets/App-1.js'))).toBe(true)
    expect(isStaleAssetError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isStaleAssetError(new Error('Unable to preload CSS for /assets/index.css'))).toBe(true)
    expect(isStaleAssetError(new Error('Cannot read properties of undefined'))).toBe(false)
  })

  it('reloads once, then lets the error screen show instead of looping', () => {
    expect(reloadForNewBuild(1_000_000)).toBe(true)
    expect(reloadForNewBuild(1_030_000)).toBe(false)
    expect(reloadForNewBuild(1_070_000)).toBe(true)
    expect(reload).toHaveBeenCalledTimes(2)
  })
})
