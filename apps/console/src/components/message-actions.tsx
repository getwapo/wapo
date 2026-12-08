import type { Message } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@wapo/ui/popover'
import { CornerUpLeft, LoaderCircle, SmilePlus, Trash2 } from 'lucide-react'
import { useRef, useState } from 'react'
import { ErrorNotice } from './ui'

const emojiPattern = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u
const emojis = [
  '👍',
  '❤️',
  '😂',
  '😮',
  '😢',
  '🙏',
  '🎉',
  '🔥',
  '👏',
  '✅',
  '💯',
  '😍',
  '👀',
  '🙌',
  '🤔',
  '😊',
]

export function MessageActions({
  message,
  canReply,
  canReact,
  onReply,
  onReact,
}: {
  message: Message
  canReply: boolean
  canReact: boolean
  onReply: () => void
  onReact: (emoji: string, key: string) => Promise<unknown>
}) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>()
  const [custom, setCustom] = useState('')
  const attempt = useRef<{ emoji: string; key: string } | null>(null)
  const own = message.reactions?.find(
    (item) => item.direction === 'outbound',
  )?.emoji

  async function react(value: string) {
    if (busy || !canReact) {
      return
    }

    const emoji = own === value ? '' : value

    if (
      emoji &&
      (!emojiPattern.test(emoji) ||
        [
          ...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(
            emoji,
          ),
        ].length !== 1)
    ) {
      setError(new Error('Elegí un solo emoji.'))

      return
    }

    if (!attempt.current || attempt.current.emoji !== emoji) {
      attempt.current = { emoji, key: crypto.randomUUID() }
    }

    setBusy(true)
    setError(undefined)

    try {
      await onReact(emoji, attempt.current.key)
      attempt.current = null
      setOpen(false)
      setCustom('')
    } catch (cause) {
      setError(cause)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="message-actions"
      data-open={open || undefined}
    >
      <button
        aria-label="Responder a este mensaje"
        disabled={!canReply || busy}
        onClick={onReply}
        title="Responder"
        type="button"
      >
        <CornerUpLeft size={17} />
      </button>
      {canReact && (
        <Popover
          onOpenChange={(value) => {
            if (!busy) {
              setOpen(value)
            }
          }}
          open={open}
        >
          <PopoverTrigger asChild>
            <button
              aria-label="Reaccionar a este mensaje"
              disabled={busy}
              title="Reaccionar"
              type="button"
            >
              {busy ? (
                <LoaderCircle
                  className="animate-spin"
                  size={17}
                />
              ) : (
                <SmilePlus size={17} />
              )}
            </button>
          </PopoverTrigger>
          <PopoverContent
            align="center"
            className="reaction-picker"
            side="top"
          >
            <span className="font-medium text-xs">Reaccionar al mensaje</span>
            <div className="reaction-picker-grid">
              {emojis.map((emoji) => (
                <button
                  aria-label={`Reaccionar con ${emoji}`}
                  aria-pressed={own === emoji}
                  disabled={busy}
                  key={emoji}
                  onClick={() => void react(emoji)}
                  type="button"
                >
                  {emoji}
                </button>
              ))}
            </div>
            <form
              className="reaction-custom"
              onSubmit={(event) => {
                event.preventDefault()
                void react(custom.trim())
              }}
            >
              <input
                aria-label="Otro emoji"
                disabled={busy}
                maxLength={32}
                onChange={(event) => setCustom(event.target.value)}
                placeholder="Otro emoji…"
                value={custom}
              />
              <Button
                disabled={busy || !custom.trim()}
                size="sm"
                type="submit"
                variant="ghost"
              >
                Aplicar
              </Button>
            </form>
            {own && (
              <Button
                className="w-full"
                disabled={busy}
                onClick={() => void react('')}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Trash2 /> Quitar reacción
              </Button>
            )}
            <ErrorNotice error={error} />
          </PopoverContent>
        </Popover>
      )}
    </div>
  )
}
