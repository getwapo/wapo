import { Button } from '@wapo/ui/button'
import {
  ArrowUp,
  Bold,
  Code2,
  Italic,
  LoaderCircle,
  Mic,
  MousePointerClick,
  Paperclip,
  Square,
  Strikethrough,
  Trash2,
} from 'lucide-react'
import { useRef } from 'react'
import type { useVoiceRecorder } from '../hooks/use-voice-recorder'
import { mediaAccept } from '../lib/chat-media'

export function ComposerTools({
  blocked,
  audio,
  hasAttachment,
  busy,
  uploading,
  canSend,
  voice,
  onFormat,
  onFile,
  onInteractive,
}: {
  blocked: boolean
  audio: boolean
  hasAttachment: boolean
  busy: boolean
  uploading: boolean
  canSend: boolean
  voice: ReturnType<typeof useVoiceRecorder>
  onFormat: (marker: string) => void
  onFile: (file: File) => void
  onInteractive: () => void
}) {
  const picker = useRef<HTMLInputElement>(null)

  return (
    <div className="composer-toolbar">
      <div className="composer-tools">
        {[
          { label: 'Negrita', marker: '*', Icon: Bold },
          { label: 'Cursiva', marker: '_', Icon: Italic },
          { label: 'Tachado', marker: '~', Icon: Strikethrough },
          { label: 'Monoespaciado', marker: '```', Icon: Code2 },
        ].map(({ label, marker, Icon }) => (
          <Button
            aria-label={label}
            disabled={blocked || audio}
            key={label}
            onClick={() => onFormat(marker)}
            onMouseDown={(event) => event.preventDefault()}
            size="icon-sm"
            title={label}
            type="button"
            variant="ghost"
          >
            <Icon />
          </Button>
        ))}
        <span className="composer-divider" />
        <Button
          aria-label="Adjuntar archivo"
          disabled={blocked}
          onClick={() => picker.current?.click()}
          size="icon-sm"
          title="Adjuntar archivo"
          type="button"
          variant="ghost"
        >
          <Paperclip />
        </Button>
        <input
          accept={mediaAccept}
          aria-label="Archivo adjunto"
          className="sr-only"
          disabled={blocked}
          onChange={(event) => {
            const file = event.target.files?.[0]

            if (file) {
              onFile(file)
            }

            event.target.value = ''
          }}
          ref={picker}
          tabIndex={-1}
          type="file"
        />
      </div>
      <div className="composer-tools">
        {voice.status === 'idle' ? (
          <>
            <Button
              aria-label="Mensaje interactivo"
              disabled={blocked}
              onClick={onInteractive}
              size="icon-sm"
              title="Mensaje interactivo"
              type="button"
              variant="ghost"
            >
              <MousePointerClick />
            </Button>
            <Button
              aria-label="Grabar audio"
              disabled={blocked || hasAttachment}
              onClick={() => void voice.start()}
              size="icon-sm"
              title="Grabar audio"
              type="button"
              variant="ghost"
            >
              <Mic />
            </Button>
          </>
        ) : (
          <>
            <Button
              aria-label="Cancelar grabación"
              onClick={voice.cancel}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Trash2 />
            </Button>
            <Button
              aria-label="Detener grabación"
              disabled={voice.status !== 'recording'}
              onClick={voice.stop}
              size="icon-sm"
              type="button"
              variant="ghost"
            >
              <Square className="text-red-500" />
            </Button>
          </>
        )}
        <Button
          aria-label={
            uploading ? 'Subiendo archivo…' : busy ? 'Enviando…' : 'Enviar'
          }
          className="composer-send"
          disabled={blocked || !canSend}
          size="icon-sm"
          title="Enviar · Enter"
          type="submit"
        >
          {busy ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
        </Button>
      </div>
    </div>
  )
}
