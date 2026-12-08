export interface Page<T> {
  data: T[]
  meta?: { has_more: boolean; after: string }
  paging?: { cursors: { after: string } }
}

export interface Customer {
  email?: string
  external_customer_id?: string | null
  id: string
  metadata?: Record<string, unknown>
  name: string
}

export interface Connection {
  access_token_expires_at?: string
  business_account_id?: string
  channel: 'webchat' | 'whatsapp'
  connection_type?: 'dedicated' | 'coexistence'
  credential_status?: 'valid' | 'expired'
  customer_id?: string
  display_phone_number?: string
  external_id?: string
  health_checked_at?: string
  health_issues?: number
  health_status?: 'healthy' | 'error' | 'warning' | 'unknown'
  id: string
  /** Meta's messaging_limit_tier label from the latest successful health check. */
  messaging_limit_tier?: string
  name?: string
  status: string
}

export type BusinessVertical =
  | 'ALCOHOL'
  | 'APPAREL'
  | 'AUTO'
  | 'BEAUTY'
  | 'EDU'
  | 'ENTERTAIN'
  | 'EVENT_PLAN'
  | 'FINANCE'
  | 'GOVT'
  | 'GROCERY'
  | 'HEALTH'
  | 'HOTEL'
  | 'NONPROFIT'
  | 'ONLINE_GAMBLING'
  | 'OTC_DRUGS'
  | 'OTHER'
  | 'PHYSICAL_GAMBLING'
  | 'PROF_SERVICES'
  | 'RESTAURANT'
  | 'RETAIL'
  | 'TRAVEL'

export interface BusinessProfile {
  about?: string
  address?: string
  description?: string
  email?: string
  profile_picture_url?: string
  vertical?: BusinessVertical
  websites?: string[]
}

export interface BusinessProfileInput
  extends Omit<BusinessProfile, 'profile_picture_url'> {
  profile_picture_handle?: string
}

export type ContactProperty = string | number | boolean | null

export interface MarketingPreference {
  detail: string
  last_event_at?: string
  marketing_allowed: boolean
  sequence: number
  source: '' | 'meta_webhook' | 'meta_delivery_error' | 'meta_synchronous_error'
  status: 'stopped' | 'resumed'
}

export interface Contact {
  business_scoped_user_id?: string
  connection_id: string
  connection_name?: string
  created_at: string
  customer_id?: string
  display_name: string
  display_name_source: 'local' | 'meta' | 'username' | 'phone'
  email?: string
  id: string
  marketing_preference: MarketingPreference
  parent_business_scoped_user_id?: string
  phone_number: string
  phone_number_id: string
  profile_name?: string
  properties: Record<string, ContactProperty>
  updated_at: string
  username?: string
  wa_id: string
}

export interface ContactInput {
  connection_id: string
  display_name: string
  email?: string
  phone_number: string
  properties?: Record<string, ContactProperty>
}

export interface Message {
  channel: string
  connection_id: string
  conversation_id?: string
  direction: 'inbound' | 'outbound'
  display_text?: string
  from?: string
  id: string
  payload: Record<string, unknown>
  reactions?: MessageReaction[]
  reply_to?: MessageReference
  status: string
  timestamp: string
  to?: string
}

export interface MessageReaction {
  actor: string
  direction: 'inbound' | 'outbound'
  emoji: string
  message_id: string
  status: string
}

export interface MessageReference {
  direction?: 'inbound' | 'outbound'
  display_text?: string
  message_id: string
  payload?: Record<string, unknown>
  unavailable: boolean
}

export interface Conversation {
  assigned_to: string
  channel: string
  connection_id: string
  contact: string
  contact_name?: string
  customer_id?: string
  has_unread?: boolean
  id: string
  last_inbound_message_id?: string
  last_message: Message
  service_window_expires_at?: string
  service_window_open?: boolean
  status: 'open' | 'closed'
  updated_at: string
}

export interface Webhook {
  active: boolean
  connection_id?: string
  events: string[]
  id: string
  url: string
}

export interface Project {
  active_keys?: number
  created_at?: string
  id: string
  logo_url?: string
  name: string
  status: 'active' | 'suspended'
}

export interface ApiKey {
  created_at?: string
  id: string
  key?: string
  name: string
  prefix: string
  revoked_at?: string | null
}

export interface ProjectEvent {
  created_at: string
  event: string
  id: string
  payload: Record<string, unknown>
}

export interface SetupLink {
  allowed_connection_types: ('coexistence' | 'dedicated')[]
  customer_id: string
  expires_at: string
  id: string
  status: 'active' | 'completed' | 'used' | 'expired' | 'revoked'
  token?: string
  url?: string
  whatsapp_setup_status: string
}

export interface SetupLinkInput {
  allowed_connection_types?: ('coexistence' | 'dedicated')[]
  allowed_origins?: string[]
  expires_at?: string
  failure_redirect_url?: string
  language?: 'en' | 'es' | 'pt' | 'hi' | 'id' | 'ar'
  meta_billing_mode?: 'customer_managed'
  provision_phone_number?: false
  reconnect_phone_number?: string
  success_redirect_url?: string
  theme_config?: Record<string, string>
}

export interface ClientOptions {
  apiKey: string
  baseUrl: string
  fetch?: typeof fetch
  tenantId?: string
  timeoutMs?: number
}

export interface CustomerInput {
  email?: string
  external_customer_id?: string
  metadata?: Record<string, unknown>
  name: string
}

export interface ConsoleUser {
  active: boolean
  all_projects: boolean
  avatar_variant: number
  created_at: string
  email: string
  id: string
  invitation_pending?: boolean
  language: 'es' | 'pt' | 'en'
  name: string
  project_ids: string[]
  project_roles?: Record<string, 'admin' | 'member' | 'viewer' | 'billing'>
  role: UserRole
}

export interface WhatsAppSettings {
  callback_url?: string
  credentials: Record<
    | 'META_APP_ID'
    | 'META_APP_SECRET'
    | 'META_EMBEDDED_SIGNUP_CONFIG_ID'
    | 'META_VERIFY_TOKEN',
    boolean
  >
  graph_version: string
  onboarding_ready: boolean
  public_https: boolean
  public_url: string
}

export interface ProjectSettings extends Project {
  branding: {
    logo_data_url: string
    accent_color: string
    theme: 'light' | 'dark'
  }
}

export interface NotificationSettings {
  customer_needs_attention: boolean
  daily_stats: boolean
  project_users: Array<{ id: string; name: string; email: string }>
  recipients: string[]
  smtp_configured: boolean
  weekly_stats: boolean
  whatsapp_disconnected: boolean
}

export interface LogEntry {
  created_at: string
  details: string
  duration_ms: number | null
  http_status: number | null
  id: string
  is_error: boolean
  metadata: Record<string, unknown>
  request_id: string
  source: 'api' | 'meta' | 'messages' | 'webhooks' | 'events'
  status: string
  summary: string
}

export type UserRole = 'admin' | 'member' | 'billing' | 'viewer'

export interface MessageTemplate {
  category: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION'
  components: Record<string, unknown>[]
  id: string
  language: string
  name: string
  rejected_reason?: string
  status: string
}

export interface TemplateInput {
  allow_category_change?: boolean
  category: MessageTemplate['category']
  components: Record<string, unknown>[]
  language: string
  name: string
  parameter_format?: 'POSITIONAL' | 'NAMED'
}
