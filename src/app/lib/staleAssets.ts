// A tab opened before a deploy still asks for the old build's chunks, which no longer exist.
// The first failure reloads onto the new build; a second one within a minute shows the
// error screen instead, so a broken deploy can't loop.

const STALE = /dynamically imported module|Importing a module script failed|Unable to preload|module script failed/i
const storageKey = 'brie:stale-reload'
const WINDOW_MS = 60_000

export function isStaleAssetError(error: unknown) {
  return error instanceof Error && STALE.test(error.message)
}

/** Reloads once onto the new build. Returns false when it already tried recently. */
export function reloadForNewBuild(now = Date.now()): boolean {
  try {
    const last = Number(sessionStorage.getItem(storageKey) || 0)
    if (now - last < WINDOW_MS) return false
    sessionStorage.setItem(storageKey, String(now))
  } catch { return false }
  window.location.reload()
  return true
}

/** The error still reaches its caller, which shows the stale-build message until the reload lands. */
export function listenForStaleAssets() {
  window.addEventListener('vite:preloadError', () => { reloadForNewBuild() })
}
