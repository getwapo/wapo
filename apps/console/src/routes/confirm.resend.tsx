import { createFileRoute } from '@tanstack/react-router'
import { AuthFlowRoute } from '../components/auth-flow-route'

export const Route = createFileRoute('/confirm/resend')({
  component: AuthFlowRoute,
})
