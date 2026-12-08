import type { Message, MessageReference } from '@nubea-ecomm/wapo-sdk'
import { contactInitials, messageTime } from '../lib/chat-time'
import { failureReason } from '../lib/message-failure'
import { dateLabel } from '../lib/message-format'
import { MessageActions } from './message-actions'
import { MessageContent } from './message-content'
import { MessageDeliveryStatus } from './message-delivery-status'
import { MessageQuote } from './message-quote'

export function ChatMessage({
  message,
  contactName,
  grouped,
  canReply,
  canReact,
  reference,
  onReply,
  onReact,
  onJump,
}: {
  message: Message
  contactName: string
  grouped: boolean
  canReply: boolean
  canReact: boolean
  reference?: MessageReference
  onReply: () => void
  onReact: (emoji: string, key: string) => Promise<unknown>
  onJump?: () => void
}) {
  const reactions = new Map<
    string,
    { count: number; actors: string[]; own: boolean }
  >()

  for (const reaction of message.reactions || []) {
    const item = reactions.get(reaction.emoji) || {
      count: 0,
      actors: [],
      own: false,
    }

    item.count += 1
    item.actors.push(reaction.direction === 'outbound' ? 'Vos' : contactName)
    item.own ||= reaction.direction === 'outbound'
    reactions.set(reaction.emoji, item)
  }

  return (
    <article
      className={`message-row ${message.direction}${grouped ? 'is-grouped' : ''}`}
      data-message-id={message.id}
    >
      {message.direction === 'inbound' && (
        <span
          aria-hidden="true"
          className={`participant-avatar${grouped ? 'is-placeholder' : ''}`}
        >
          {contactInitials(contactName)}
        </span>
      )}
      <div className="message-body">
        <div className={`message-bubble ${message.direction}`}>
          {reference && (
            <MessageQuote
              contactName={contactName}
              onJump={onJump}
              reference={reference}
            />
          )}
          <MessageContent message={message} />
          <small className="message-meta">
            <time title={dateLabel(message.timestamp)}>
              {messageTime(message.timestamp)}
            </time>
            {message.direction === 'outbound' && (
              <MessageDeliveryStatus
                reason={failureReason(
                  (message as { statuses?: unknown }).statuses,
                )}
                status={message.status}
              />
            )}
          </small>
        </div>
        {reactions.size > 0 && (
          // biome-ignore lint/a11y/useSemanticElements: a labelled group of reaction chips, not a form <fieldset>
          <div
            aria-label="Reacciones"
            className="message-reactions"
            role="group"
          >
            {[...reactions].map(([emoji, item]) => (
              <span
                aria-label={`${emoji}: ${item.actors.join(', ')}`}
                className={item.own ? 'reaction-chip is-own' : 'reaction-chip'}
                key={emoji}
                role="img"
                title={item.actors.join(', ')}
              >
                {emoji}
                {item.count > 1 && <b>{item.count}</b>}
              </span>
            ))}
          </div>
        )}
        {canReply && (
          <MessageActions
            canReact={canReact}
            canReply={canReply}
            message={message}
            onReact={onReact}
            onReply={onReply}
          />
        )}
      </div>
    </article>
  )
}
