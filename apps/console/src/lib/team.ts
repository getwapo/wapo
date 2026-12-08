export interface TeamMember {
  active: boolean
  avatar_variant?: number
  created_at?: string
  email: string
  id: string
  name: string
  role: 'admin' | 'member' | 'viewer' | 'billing'
}

export const teamRoles = [
  ['admin', 'team.admin'],
  ['member', 'team.member'],
  ['viewer', 'team.viewer'],
  ['billing', 'team.billing'],
] as const
