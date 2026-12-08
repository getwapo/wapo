import { createFileRoute } from '@tanstack/react-router'
import { EntityDetailPage } from '../../pages/entity-detail-page'

export const Route = createFileRoute('/_app/connections/$id')({
  component: () => <EntityDetailPage kind="connections" />,
})
