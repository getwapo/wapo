import { defineMiddleware } from 'nitro'

export const noStore = {
  'cache-control': 'no-store',
  'cdn-cache-control': 'no-store',
}

/**
 * Responses produced by the app (HTML shell, runtime config, health) are never
 * reused across releases or configuration changes. Hashed /assets/** are
 * served before this middleware by Nitro's static handler, which marks them
 * immutable.
 */
export default defineMiddleware(async (event, next) => {
  const response = await next()

  for (const [name, value] of Object.entries(noStore)) {
    if (response instanceof Response) {
      response.headers.set(name, value)
    } else {
      event.res.headers.set(name, value)
    }
  }

  return response
})
