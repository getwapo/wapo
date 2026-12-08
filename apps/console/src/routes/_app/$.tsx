import { createFileRoute, Navigate } from '@tanstack/react-router'

// Unknown workspace paths fall back to the overview, as before.
export const Route = createFileRoute('/_app/$')({
  component: () => (
    <Navigate
      replace
      to="/"
    />
  ),
})
