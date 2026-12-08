import { createFileRoute } from '@tanstack/react-router'
import { UsersPage } from '../../pages/users-page'

export const Route = createFileRoute('/_app/users')({
  component: () => <UsersPage />,
})
