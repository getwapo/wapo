import { defaultApiUrl, type RuntimeConfig } from '../app/runtime-config'

const trailingSlashes = /\/+$/

/**
 * The only configuration the browser receives. Never spread the environment
 * here: anything added to RuntimeConfig becomes public.
 */
export function runtimeConfig(env: Record<string, string | undefined>) {
  const value = env.WAPO_API_URL?.trim()

  if (!value) {
    return { apiUrl: defaultApiUrl } satisfies RuntimeConfig
  }

  let url: URL

  try {
    url = new URL(value)
  } catch {
    throw new Error(`WAPO_API_URL is not a valid URL: ${value}`)
  }

  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error(`WAPO_API_URL must use http or https: ${value}`)
  }

  return {
    apiUrl: value.replace(trailingSlashes, ''),
  } satisfies RuntimeConfig
}

export function runtimeConfigScript(env: Record<string, string | undefined>) {
  // Escape "<" so the value can never close a surrounding <script> element.
  const json = JSON.stringify(runtimeConfig(env)).replace(/</g, '\\u003c')

  return `window.__WAPO_CONFIG__ = Object.freeze(${json});\n`
}
