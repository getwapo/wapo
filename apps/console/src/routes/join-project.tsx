import { createFileRoute } from '@tanstack/react-router'
import { JoinProjectRoute } from '../components/join-project-route'

export const Route = createFileRoute('/join-project')({
  component: JoinProjectRoute,
})
