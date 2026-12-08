import type { Connection, Conversation, Message } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@wapo/ui/popover'
import {
  ArrowLeft,
  CircleCheck,
  FileText,
  RotateCcw,
  UserRound,
} from 'lucide-react'
import { useState } from 'react'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { useConversationRead } from '../hooks/use-conversation-read'
import { useConversationReply } from '../hooks/use-conversation-reply'
import { usePaged } from '../hooks/use-paged'
import { ChatComposer } from './chat-composer'
import { ChatLoader } from './chat-loader'
import { WhatsAppIcon } from './icons/whatsapp-icon'
import { MessageTimeline } from './message-timeline'
import { TemplateSendDialog } from './template-send-dialog'
import { ErrorNotice, Status } from './ui'

export function ConversationThread({
  id,
  onBack,
}: {
  id: string
  onBack?: () => void
}) {
  const { client, session } = useSession()
  const readOnly = !permissions(session).canWrite
  const [assignedTo, setAssignedTo] = useState<string | null>(null)
  const [templateOpen, setTemplateOpen] = useState(false)
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const conversation = useApi<{ data: Conversation }>(
    `/v1/conversations/${encodeURIComponent(id)}`,
    { poll: 1500 },
  )
  const messages = usePaged<Message>(
    `/v1/conversations/${encodeURIComponent(id)}/messages`,
    1500,
  )
  const c = conversation.data?.data

  useConversationRead(id, c, Boolean(messages.data), conversation.dataUpdatedAt)
  const connection = useApi<{ data: Connection }>(
    `/v1/connections/${encodeURIComponent(c?.connection_id || '')}`,
    { enabled: Boolean(c?.connection_id) },
  )
  const serviceWindowOpen = c?.service_window_open === true
  const reply = useConversationReply(id)
  const reaction = useConversationReply(id)
  const update = useAction(
    (input: { status?: 'open' | 'closed'; assigned_to?: string }) =>
      client.updateConversation(id, input),
  )
  const pending: Message | undefined =
    reply.isPending && reply.variables && c
      ? {
          id: `pending-${reply.variables.key}`,
          connection_id: c.connection_id,
          conversation_id: id,
          channel: c.channel,
          direction: 'outbound',
          status: 'pending',
          timestamp: new Date(reply.submittedAt).toISOString(),
          payload: reply.variables.payload || {
            type: 'text',
            text: { body: reply.variables.text },
          },
        }
      : undefined

  if (conversation.isLoading) {
    return <ChatLoader full />
  }

  return (
    <div className="conversation-thread">
      <ErrorNotice error={conversation.error} />
      {c && (
        <>
          <header className="thread-header">
            <div className="flex min-w-0 items-center gap-3">
              {onBack && (
                <Button
                  aria-label="Volver a conversaciones"
                  className="thread-back"
                  onClick={onBack}
                  size="icon-sm"
                  variant="ghost"
                >
                  <ArrowLeft />
                </Button>
              )}
              <span className="contact-avatar thread-contact-avatar">
                {(c.contact_name || c.contact).slice(0, 2).toUpperCase()}
              </span>
              <div className="min-w-0">
                <b className="block truncate">{c.contact_name || c.contact}</b>
                <small className="flex items-center gap-1.5">
                  <WhatsAppIcon size={12} />
                  {c.contact} · WhatsApp
                </small>
              </div>
            </div>
            <div className="thread-actions">
              <Status
                label={serviceWindowOpen ? 'Ventana 24 h' : 'Requiere template'}
                value={serviceWindowOpen ? 'active' : 'expired'}
              />
              <Popover>
                <PopoverTrigger asChild>
                  <Button
                    size="sm"
                    variant="ghost"
                  >
                    <UserRound /> {c.assigned_to || 'Sin asignar'}
                  </Button>
                </PopoverTrigger>
                <PopoverContent align="end">
                  <form
                    className="grid gap-3"
                    onSubmit={(event) => {
                      event.preventDefault()
                      update.mutate({
                        assigned_to: assignedTo ?? c.assigned_to,
                      })
                    }}
                  >
                    <label
                      className="font-medium text-xs"
                      htmlFor="conversation-assignee"
                    >
                      Responsable
                    </label>
                    <Input
                      disabled={readOnly}
                      id="conversation-assignee"
                      maxLength={120}
                      onChange={(event) => setAssignedTo(event.target.value)}
                      placeholder="Sin asignar"
                      value={assignedTo ?? c.assigned_to}
                    />
                    <Button
                      disabled={readOnly || update.isPending}
                      size="sm"
                    >
                      {update.isPending ? 'Guardando…' : 'Guardar responsable'}
                    </Button>
                  </form>
                </PopoverContent>
              </Popover>
              <Button
                disabled={readOnly || update.isPending}
                onClick={() =>
                  update.mutate({
                    status: c.status === 'open' ? 'closed' : 'open',
                  })
                }
                size="sm"
                variant="ghost"
              >
                {c.status === 'open' ? <CircleCheck /> : <RotateCcw />}
                {update.isPending
                  ? 'Guardando…'
                  : c.status === 'open'
                    ? 'Cerrar'
                    : 'Reabrir'}
              </Button>
            </div>
          </header>
          <ErrorNotice error={update.error} />
          <MessageTimeline
            canInteract={!readOnly && serviceWindowOpen && !reply.isPending}
            contactName={c.contact_name || c.contact}
            conversationID={c.id}
            error={messages.error}
            hasMore={messages.hasNextPage}
            loading={messages.isLoading}
            loadingMore={messages.isFetchingNextPage}
            loadMore={() => void messages.fetchNextPage()}
            messages={messages.items}
            onReact={(message, emoji, key) =>
              reaction.mutateAsync({
                payload: {
                  type: 'reaction',
                  reaction: { message_id: message.id, emoji },
                },
                key,
              })
            }
            onReply={setReplyTo}
            pending={pending}
          />
          {serviceWindowOpen ? (
            <ChatComposer
              connection={c.connection_id}
              contactName={c.contact_name || c.contact}
              disabled={readOnly || reply.isPending}
              expiresAt={c.service_window_expires_at}
              onCancelReply={() => setReplyTo(null)}
              onSend={async (payload, key) => {
                const result = await reply.mutateAsync({
                  payload: replyTo
                    ? { ...payload, context: { message_id: replyTo.id } }
                    : payload,
                  key,
                })

                setReplyTo(null)

                return result
              }}
              replyTo={replyTo}
            />
          ) : (
            <div className="reply-form closed-window-composer">
              <div>
                <strong>La ventana de 24 horas está cerrada</strong>
                <small>Retomá el contacto con un template aprobado.</small>
              </div>
              <Button
                disabled={readOnly || !connection.data?.data}
                onClick={() => setTemplateOpen(true)}
              >
                <FileText /> Enviar template
              </Button>
            </div>
          )}
          {templateOpen && connection.data?.data && (
            <TemplateSendDialog
              connection={connection.data.data}
              onClose={() => setTemplateOpen(false)}
              recipient={c.contact}
              title="Retomar conversación"
            />
          )}
        </>
      )}
    </div>
  )
}
