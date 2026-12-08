import { createStart } from '@tanstack/react-start'

// Sessions live in browser storage, so nothing can be rendered on the server:
// the Node server only serves the document shell, runtime config and health.
export const startInstance = createStart(() => ({ defaultSsr: false }))
