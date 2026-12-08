import type { Message } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Textarea } from '@wapo/ui/textarea'
import { Paperclip, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useSession } from '../app/session-context'
import { useVoiceRecorder } from '../hooks/use-voice-recorder'
import {
  mediaLimit,
  mediaPayload,
  type UploadedMedia,
  uploadChatMedia,
} from '../lib/chat-media'
import { dateLabel } from '../lib/message-format'
import { ComposerTools } from './composer-tools'
import { InteractiveMessageDialog } from './interactive-message-dialog'
import { MessageQuote } from './message-quote'
import { ErrorNotice } from './ui'

export function ChatComposer({
  connection,
  disabled,
  expiresAt,
  onSend,
  replyTo,
  contactName = 'Contacto',
  onCancelReply,
}: {
  connection: string
  disabled: boolean
  expiresAt?: string
  onSend: (payload: Record<string, unknown>, key: string) => Promise<unknown>
  replyTo?: Message | null
  contactName?: string
  onCancelReply?: () => void
}) {
  const { session } = useSession()
  const [text, setText] = useState('')
  const [key, setKey] = useState(() => crypto.randomUUID())
  const [attachment, setAttachment] = useState<{
    file: File
    voice: boolean
  } | null>(null)
  const [preview, setPreview] = useState('')
  const [interactive, setInteractive] = useState(false)
  const [busy, setBusy] = useState(false)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<unknown>()
  const textarea = useRef<HTMLTextAreaElement>(null)
  const uploaded = useRef<UploadedMedia | null>(null)
  const voice = useVoiceRecorder((file) => selectFile(file, true))
  const recording = voice.status !== 'idle'
  const audio = Boolean(attachment?.file.type.startsWith('audio/'))
  const blocked = disabled || busy || recording

  useEffect(() => {
    setKey(crypto.randomUUID())

    if (replyTo?.id) {
      textarea.current?.focus()
    }
  }, [replyTo?.id])

  useEffect(() => {
    if (!attachment) {
      setPreview('')

      return
    }

    const url = URL.createObjectURL(attachment.file)

    setPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [attachment])

  function selectFile(file: File | null, isVoice = false) {
    setError(undefined)

    if (file && (!file.size || file.size > mediaLimit(file))) {
      setError(
        new Error(
          'Archivo vacío o demasiado grande. Máximos: imágenes 5 MB; audio/video 16 MB; documentos 100 MB.',
        ),
      )

      return
    }

    setAttachment(file ? { file, voice: isVoice } : null)
    uploaded.current = null
    setKey(crypto.randomUUID())
  }

  function edit(value: string) {
    setText(value)
    setKey(crypto.randomUUID())
    setError(undefined)
  }

  function format(marker: string) {
    const element = textarea.current

    if (!element || blocked) {
      return
    }

    const start = element.selectionStart,
      end = element.selectionEnd
    const selected = text.slice(start, end) || 'texto'

    if (
      start !== end &&
      text.slice(0, start).endsWith(marker) &&
      text.slice(end).startsWith(marker)
    ) {
      edit(
        `${text.slice(0, start - marker.length)}${selected}${text.slice(end + marker.length)}`,
      )
      requestAnimationFrame(() => {
        element.focus()
        element.setSelectionRange(start - marker.length, end - marker.length)
      })

      return
    }

    edit(
      `${text.slice(0, start)}${marker}${selected}${marker}${text.slice(end)}`,
    )
    requestAnimationFrame(() => {
      element.focus()
      element.setSelectionRange(
        start + marker.length,
        start + marker.length + selected.length,
      )
    })
  }

  async function send() {
    if (blocked || !(text.trim() || attachment)) {
      return
    }

    setBusy(true)
    setError(undefined)

    try {
      let payload: Record<string, unknown> = {
        type: 'text',
        text: { body: text.trim() },
      }

      if (attachment) {
        if (!uploaded.current) {
          setUploading(true)
          uploaded.current = await uploadChatMedia(
            session,
            connection,
            attachment.file,
            attachment.voice,
          )
          setUploading(false)
        }

        payload = mediaPayload(uploaded.current, audio ? '' : text)
      }

      await onSend(payload, key)

      if (!audio) {
        setText('')
      }

      selectFile(null)
      setKey(crypto.randomUUID())
    } catch (cause) {
      setError(cause)
    } finally {
      setBusy(false)
      setUploading(false)
    }
  }

  return (
    <div className="chat-composer-area">
      <ErrorNotice
        error={error || (voice.error ? new Error(voice.error) : undefined)}
      />
      <form
        className="chat-composer"
        onSubmit={(event) => {
          event.preventDefault()
          void send()
        }}
      >
        {replyTo && (
          <div className="composer-reply">
            <MessageQuote
              contactName={contactName}
              reference={{
                message_id: replyTo.id,
                unavailable: false,
                direction: replyTo.direction,
                payload: replyTo.payload,
                display_text: replyTo.display_text,
              }}
            />
            <Button
              aria-label="Cancelar respuesta"
              disabled={busy}
              onClick={onCancelReply}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X />
            </Button>
          </div>
        )}
        {attachment && (
          <div className="composer-attachment">
            {audio && preview ? (
              // biome-ignore lint/a11y/useMediaCaption: preview of the user's own voice recording; no captions exist
              <audio
                aria-label="Vista previa del audio"
                controls
                src={preview}
              />
            ) : (
              <>
                <Paperclip size={17} />
                <div className="min-w-0">
                  <strong>{attachment.file.name}</strong>
                  <span>
                    {(attachment.file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                </div>
              </>
            )}
            <Button
              aria-label="Quitar adjunto"
              disabled={busy}
              onClick={() => selectFile(null)}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <X />
            </Button>
          </div>
        )}
        {recording ? (
          <div
            className="composer-recording"
            role="status"
          >
            <span className="recording-dot" />
            {voice.status === 'requesting'
              ? 'Esperando permiso del micrófono…'
              : `Grabando ${Math.floor(voice.seconds / 60)
                  .toString()
                  .padStart(
                    2,
                    '0',
                  )}:${(voice.seconds % 60).toString().padStart(2, '0')}`}
            <span className="ml-auto text-muted-foreground text-xs">
              Máx. 2 min
            </span>
          </div>
        ) : audio ? (
          <p className="composer-audio-hint">
            {attachment?.voice
              ? 'Nota de voz lista para enviar.'
              : 'Audio listo para enviar.'}
            {text && ' Tu borrador de texto se conserva.'}
          </p>
        ) : (
          <Textarea
            aria-label="Responder conversación"
            disabled={disabled || busy}
            maxLength={attachment ? 1024 : 4096}
            onChange={(event) => edit(event.target.value)}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing) {
                return
              }

              if (
                (event.metaKey || event.ctrlKey) &&
                ['b', 'i'].includes(event.key.toLowerCase())
              ) {
                event.preventDefault()
                format(event.key.toLowerCase() === 'b' ? '*' : '_')
              }

              if (event.key === 'Enter' && !event.shiftKey) {
                event.preventDefault()
                void send()
              }
            }}
            placeholder="Escribí un mensaje…"
            ref={textarea}
            rows={1}
            value={text}
          />
        )}
        <ComposerTools
          audio={audio}
          blocked={blocked}
          busy={busy}
          canSend={Boolean(text.trim() || attachment)}
          hasAttachment={Boolean(attachment)}
          onFile={selectFile}
          onFormat={format}
          onInteractive={() => setInteractive(true)}
          uploading={uploading}
          voice={voice}
        />
      </form>
      <div className="composer-hint">
        <span>Shift + Enter para una nueva línea</span>
        {expiresAt && (
          <span title={`Ventana abierta hasta ${dateLabel(expiresAt)}`}>
            Ventana de 24 h abierta
          </span>
        )}
      </div>
      {interactive && (
        <InteractiveMessageDialog
          onClose={() => setInteractive(false)}
          onSend={onSend}
        />
      )}
    </div>
  )
}
