type LegacyHashWindow = Pick<
  Window,
  'location' | 'history' | 'addEventListener' | 'dispatchEvent'
>

/**
 * Emails sent before the console moved to path routing link to
 * `/#/<path>?<query>`. This rewrites them to `/<path>?<query>` with a history
 * replace: once on load (before the router reads the URL) and again if a
 * legacy hash is set later, notifying the router with a popstate event.
 *
 * It is serialized into an inline <head> script, so it must stay
 * self-contained (no imports or outer references).
 */
export function installLegacyHashRedirect(win: LegacyHashWindow) {
  function redirect() {
    const hash = win.location.hash

    if (!hash.startsWith('#/')) {
      return false
    }

    win.history.replaceState(win.history.state, '', hash.slice(1))

    return true
  }

  redirect()
  win.addEventListener('hashchange', () => {
    if (redirect()) {
      win.dispatchEvent(
        new PopStateEvent('popstate', { state: win.history.state }),
      )
    }
  })
}

export const legacyHashRedirectScript = `(${installLegacyHashRedirect.toString()})(window)`
