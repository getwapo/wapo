import { useLocation, useNavigate } from '@tanstack/react-router'
import { useSession } from '../app/session-context'
import { ProfileDialog } from './profile-dialog'

export function ProfileRouteDialog() {
  const { session } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const query = new URLSearchParams(location.searchStr)
  const tab = query.get('profile')

  if (!session?.user || (tab !== 'security' && tab !== 'profile')) {
    return null
  }

  return (
    <ProfileDialog
      initialTab={tab}
      key={tab}
      onClose={() => {
        query.delete('profile')
        void navigate({
          to: '.',
          search: Object.fromEntries(query),
          replace: true,
        })
      }}
    />
  )
}
