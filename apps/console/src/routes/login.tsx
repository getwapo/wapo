import { Navigate, createFileRoute } from '@tanstack/react-router'

// Without a session the root gate renders the login form on any path; once
// signed in, /login just leads to the workspace.
export const Route = createFileRoute('/login')({
  component: () => (
    <Navigate
      to="/"
      replace
    />
  ),
})
