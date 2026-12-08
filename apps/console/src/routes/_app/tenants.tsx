import { createFileRoute } from '@tanstack/react-router'
import { TenantsPage } from '../../pages/tenants-page'

export const Route = createFileRoute('/_app/tenants')({
  component: () => <TenantsPage />,
})
