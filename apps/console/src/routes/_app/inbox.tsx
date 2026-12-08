import { createFileRoute } from '@tanstack/react-router'
import { InboxPage } from '../../pages/inbox-page'

export const Route = createFileRoute('/_app/inbox')({
  component: () => <InboxPage />,
})
