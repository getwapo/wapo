import type {
  Connection,
  Conversation,
  Customer,
  Page,
} from '@nubea-ecomm/wapo-sdk'
import { useNavigate, useSearch } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { MessagesSquare, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { ConversationListSkeleton } from '../components/conversation-list-skeleton'
import { ConversationThread } from '../components/conversation-thread'
import { FilterCombobox } from '../components/filter-combobox'
import { NewChatDialog } from '../components/new-chat-dialog'
import { Empty, ErrorNotice } from '../components/ui'
import { useApi } from '../hooks/use-api'
import { usePaged } from '../hooks/use-paged'
import { contactInitials, conversationTime } from '../lib/chat-time'
import { dateLabel, messageText } from '../lib/message-format'

export function InboxPage() {
  const { session } = useSession()
  const { t } = useI18n()
  const params = useSearch({ strict: false })
  const navigate = useNavigate()
  const setParams = (next: Record<string, string>) =>
    void navigate({ to: '.', search: next })
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('open')
  const [customer, setCustomer] = useState('')
  const [creating, setCreating] = useState(false)
  const connection = params.connection || ''
  const selected = params.chat || ''
  const query = new URLSearchParams()

  if (connection) {
    query.set('connection_id', connection)
  }

  if (customer) {
    query.set('customer_id', customer)
  }

  if (status) {
    query.set('status', status)
  }

  const chats = usePaged<Conversation>(
    `/v1/conversations${query.size ? `?${query}` : ''}`,
    1500,
  )
  const connections = useApi<Page<Connection>>('/v1/connections')
  const customers = useApi<Page<Customer>>('/v1/customers')
  const availableConnections = (connections.data?.data || []).filter(
    (item) => !customer || item.customer_id === customer,
  )
  const filtered = chats.items.filter((conversation) =>
    `${conversation.contact} ${conversation.contact_name || ''} ${messageText(conversation.last_message)}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  function select(id: string) {
    setParams({ ...(connection ? { connection } : {}), chat: id })
  }

  return (
    <div className={`inbox ${selected ? 'has-selection' : ''}`}>
      <section
        aria-label={t('inbox.conversations')}
        className="conversation-list"
      >
        <div className="inbox-list-header">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h1>{t('inbox.title')}</h1>
              <span
                aria-label={t('inbox.online')}
                className="size-2 rounded-full bg-emerald-500"
                role="img"
              />
            </div>
            <Button
              aria-label={t('inbox.new')}
              disabled={!session?.tenantId}
              onClick={() => setCreating(true)}
              size="icon-sm"
              variant="ghost"
            >
              <Plus />
            </Button>
          </div>
          <div className="search-input">
            <Search size={15} />
            <Input
              aria-label={t('inbox.search')}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t('inbox.searchPlaceholder')}
              value={search}
            />
          </div>
          <div className="inbox-filters">
            <FilterCombobox
              label={t('inbox.statusFilter')}
              onChange={setStatus}
              options={[
                { value: 'open', label: t('inbox.active') },
                { value: 'closed', label: t('inbox.closed') },
                { value: '', label: t('common.all') },
              ]}
              value={status}
            />
            <FilterCombobox
              label={t('inbox.customerFilter')}
              onChange={(value) => {
                setCustomer(value)
                setParams({})
              }}
              options={[
                { value: '', label: t('inbox.allCustomers') },
                ...(customers.data?.data || []).map((item) => ({
                  value: item.id,
                  label: item.name,
                  keywords: item.external_customer_id || '',
                })),
              ]}
              searchPlaceholder={t('search')}
              value={customer}
            />
          </div>
          <FilterCombobox
            label={t('inbox.connectionFilter')}
            onChange={(value) => setParams(value ? { connection: value } : {})}
            options={[
              { value: '', label: t('inbox.allConnections') },
              ...availableConnections.map((item) => ({
                value: item.id,
                label: item.name || item.display_phone_number || item.id,
                keywords: `${item.display_phone_number || ''} ${item.external_id || ''}`,
              })),
            ]}
            searchPlaceholder={t('search')}
            value={connection}
          />
        </div>
        <ErrorNotice
          error={chats.error || connections.error || customers.error}
        />
        <div className="conversation-results">
          {chats.isLoading && <ConversationListSkeleton />}
          {filtered.map((conversation) => (
            <button
              className={`conversation-preview ${selected === conversation.id ? 'selected' : ''}`}
              key={conversation.id}
              onClick={() => select(conversation.id)}
              type="button"
            >
              <span className="contact-avatar">
                {contactInitials(
                  conversation.contact_name || conversation.contact,
                )}
              </span>
              <div className="conversation-preview-body">
                <div className="conversation-preview-heading">
                  <b>{conversation.contact_name || conversation.contact}</b>
                  <small title={dateLabel(conversation.updated_at)}>
                    {conversationTime(conversation.updated_at)}
                  </small>
                </div>
                <p className="conversation-preview-text">
                  {messageText(conversation.last_message)}
                </p>
                <span className="conversation-meta">
                  {conversation.assigned_to || t('common.unassigned')}
                  {conversation.has_unread && (
                    <i
                      aria-label="Mensajes sin leer"
                      role="img"
                    />
                  )}
                </span>
              </div>
            </button>
          ))}
          {!(filtered.length || chats.isLoading || chats.error) && (
            <Empty title={t('inbox.noChats')}>
              {search ? t('noResults') : t('inbox.noChatsDescription')}
            </Empty>
          )}
          {chats.hasNextPage && (
            <Button
              className="w-full"
              disabled={chats.isFetchingNextPage}
              onClick={() => void chats.fetchNextPage()}
              variant="ghost"
            >
              {chats.isFetchingNextPage
                ? t('common.loading')
                : t('common.loadMore')}
            </Button>
          )}
        </div>
      </section>
      <section className="thread-panel">
        {selected ? (
          <ConversationThread
            id={selected}
            key={selected}
            onBack={() => setParams(connection ? { connection } : {})}
          />
        ) : (
          <div className="thread-empty">
            <MessagesSquare size={42} />
            <h2>{t('inbox.selectConversation')}</h2>
            <p>{t('inbox.selectDescription')}</p>
          </div>
        )}
      </section>
      {creating && (
        <NewChatDialog
          onClose={() => setCreating(false)}
          onCreated={select}
        />
      )}
    </div>
  )
}
