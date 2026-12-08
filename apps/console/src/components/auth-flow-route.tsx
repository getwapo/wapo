import { useLocation } from '@tanstack/react-router'
import { AuthFlowPage } from '../pages/auth-flow-page'

/** Shared component for the /register, /confirm* and /recover* routes. */
export function AuthFlowRoute() {
  const { pathname, searchStr } = useLocation()

  return (
    <AuthFlowPage
      key={pathname + searchStr}
      flow={pathname}
    />
  )
}
