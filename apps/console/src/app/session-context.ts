import type {
  ConsoleUser,
  WapoAdminClient,
  WapoClient,
} from '@nubea-ecomm/wapo-sdk'
import { createContext, useContext } from 'react'

export interface Session {
  expiresAt?: string
  id: string
  key: string
  remember?: boolean
  role: 'operator' | 'project'
  tenantId: string
  tenantName: string
  url: string
  user?: ConsoleUser
}

export interface SessionContextValue {
  admin: WapoAdminClient
  client: WapoClient
  connect: (url: string, key: string, role: Session['role']) => Promise<void>
  connectUser: (
    url: string,
    email: string,
    password: string,
    remember?: boolean,
  ) => Promise<void>
  disconnect: () => void
  refreshAccess: (preferredProject?: string) => Promise<void>
  selectTenant: (id: string, name: string) => void
  session: Session | null
  updateProfile: (input: {
    name?: string
    email?: string
    language?: 'es' | 'pt' | 'en'
    avatar_variant?: number
  }) => Promise<void>
}

export const SessionContext = createContext<SessionContextValue | null>(null)

export function useSession() {
  const value = useContext(SessionContext)

  if (!value) {
    throw new Error('SessionProvider is missing')
  }

  return value
}
