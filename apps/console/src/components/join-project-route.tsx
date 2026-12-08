import { useLocation } from '@tanstack/react-router'
import { JoinProjectPage } from '../pages/join-project-page'

/** Remounts the page when the invitation token in the URL changes. */
export function JoinProjectRoute() {
  const { searchStr } = useLocation()

  return <JoinProjectPage key={searchStr} />
}
