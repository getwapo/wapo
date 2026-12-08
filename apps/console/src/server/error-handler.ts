import { defineErrorHandler } from 'nitro'
import { noStore } from './cache-headers'

/**
 * Errors are never cacheable. This matters most for a missing hashed asset
 * during a rolling deploy: its 404 (never the HTML shell) must not be kept by
 * the browser or a CDN.
 */
export default defineErrorHandler(async (error, event, { defaultHandler }) => {
  const result = await defaultHandler(error, event, { silent: true })
  const headers = new Headers(result.headers)

  for (const [name, value] of Object.entries(noStore)) {
    headers.set(name, value)
  }

  if (typeof result.body !== 'string') {
    headers.set('content-type', 'application/json; charset=utf-8')
  }

  return new Response(
    typeof result.body === 'string'
      ? result.body
      : JSON.stringify(result.body ?? null),
    { status: result.status, statusText: result.statusText, headers },
  )
})
