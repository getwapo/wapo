import { createFileRoute } from '@tanstack/react-router'
import { runtimeConfigScript } from '../server/runtime-config'

// Loaded by a blocking <script> in the document head, so the client knows the
// API URL before the bundle runs. Read per request: changing WAPO_API_URL only
// needs a restart, never a rebuild.
export const Route = createFileRoute('/runtime-config.js')({
  server: {
    handlers: {
      GET: () =>
        new Response(runtimeConfigScript(process.env), {
          headers: {
            'cache-control': 'no-store',
            'content-type': 'text/javascript; charset=utf-8',
            'x-content-type-options': 'nosniff',
          },
        }),
    },
  },
})
