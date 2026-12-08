const trailingSlashes = /\/+$/

export interface RuntimeConfig {
  apiUrl: string
}

declare global {
  interface Window {
    __WAPO_CONFIG__?: Partial<RuntimeConfig>
  }
}

export const defaultApiUrl = 'http://localhost:8080'

/**
 * The API base URL served by the console server at runtime
 * (`/runtime-config.js`, from `WAPO_API_URL`). It is read on every call so a
 * redeploy with another URL never needs a rebuild.
 */
export function apiUrl() {
  const configured =
    typeof window === 'undefined' ? undefined : window.__WAPO_CONFIG__?.apiUrl

  return (configured || defaultApiUrl).replace(trailingSlashes, '')
}
