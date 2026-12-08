import { Navigate, Outlet, useLocation } from '@tanstack/react-router'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { AppShell } from './app-shell'

export function WorkspaceLayout() {
  return (
    <AppShell>
      <PermissionGuard />
    </AppShell>
  )
}

function PermissionGuard() {
  const { session } = useSession()
  const { pathname } = useLocation()

  return permissions(session).canVisit(pathname) ? (
    <Outlet />
  ) : (
    <Navigate
      replace
      to="/"
    />
  )
}
