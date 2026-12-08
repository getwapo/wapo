import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { Textarea } from '@wapo/ui/textarea'
import {
  ExternalLink,
  List,
  MessageSquare,
  Send,
  UserRound,
  Workflow,
} from 'lucide-react'
import { useState } from 'react'
import {
  type InteractiveKind,
  initialInteractiveDraft,
  interactivePayload,
} from '../lib/interactive-message'
import { FormDialog } from './form-dialog'
import { InteractiveOptions } from './interactive-options'
import { ErrorNotice, Field } from './ui'

const kinds = [
  { id: 'button', label: 'Botones', Icon: MessageSquare },
  { id: 'list', label: 'Lista', Icon: List },
  { id: 'cta_url', label: 'Enlace', Icon: ExternalLink },
  { id: 'flow', label: 'Flow', Icon: Workflow },
  { id: 'contacts', label: 'Contacto', Icon: UserRound },
] as const

export function InteractiveMessageDialog({
  onSend,
  onClose,
}: {
  onSend: (payload: Record<string, unknown>, key: string) => Promise<unknown>
  onClose: () => void
}) {
  const [draft, setDraft] = useState(initialInteractiveDraft)
  const [header, setHeader] = useState(false)
  const [key, setKey] = useState(() => crypto.randomUUID())
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>()
  const change = (patch: Partial<typeof draft>) => {
    setDraft((current) => ({ ...current, ...patch }))
    setKey(crypto.randomUUID())
    setError(undefined)
  }

  async function send() {
    if (busy) {
      return
    }

    try {
      const payload = interactivePayload({
        ...draft,
        header: header ? draft.header : '',
      })

      setBusy(true)
      await onSend(payload, key)
      onClose()
    } catch (cause) {
      setError(cause)
    } finally {
      setBusy(false)
    }
  }

  return (
    <FormDialog
      contentClassName="sm:max-w-2xl"
      description="Botones, listas y otras formas de continuar la conversación."
      onClose={() => {
        if (!busy) {
          onClose()
        }
      }}
      title="Enviar mensaje interactivo"
    >
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <fieldset
          className="grid min-w-0 gap-5"
          disabled={busy}
        >
          {/* biome-ignore lint/a11y/useSemanticElements: a group of toggle buttons, not a form <fieldset> */}
          <div
            aria-label="Tipo de mensaje"
            className="interactive-tabs"
            role="group"
          >
            {kinds.map(({ id, label, Icon }) => (
              <button
                aria-pressed={draft.kind === id}
                key={id}
                onClick={() =>
                  change({
                    kind: id as InteractiveKind,
                    choices: draft.choices.slice(0, id === 'button' ? 3 : 10),
                  })
                }
                type="button"
              >
                <Icon size={14} />
                {label}
              </button>
            ))}
          </div>
          {draft.kind !== 'contacts' && (
            <>
              <Field label="Encabezado (opcional)">
                <NativeSelect
                  onChange={(e) => {
                    setHeader(e.target.value === 'text')
                    setKey(crypto.randomUUID())
                  }}
                  value={header ? 'text' : 'none'}
                >
                  <option value="none">Sin encabezado</option>
                  <option value="text">Texto</option>
                </NativeSelect>
              </Field>
              {header && (
                <Input
                  aria-label="Texto del encabezado"
                  maxLength={60}
                  onChange={(e) => change({ header: e.target.value })}
                  placeholder="Encabezado"
                  value={draft.header}
                />
              )}
              <Field
                hint={`${draft.body.length}/1024`}
                label="Cuerpo del mensaje"
              >
                <Textarea
                  maxLength={1024}
                  onChange={(e) => change({ body: e.target.value })}
                  placeholder="Escribí el mensaje…"
                  required
                  rows={4}
                  value={draft.body}
                />
              </Field>
              <Field label="Pie (opcional)">
                <Input
                  maxLength={60}
                  onChange={(e) => change({ footer: e.target.value })}
                  placeholder="Texto al pie"
                  value={draft.footer}
                />
              </Field>
            </>
          )}
          <InteractiveOptions
            change={change}
            disabled={busy}
            draft={draft}
          />
        </fieldset>
        <ErrorNotice error={error} />
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button
            disabled={busy}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button
            className="chat-primary-button"
            disabled={busy}
            type="submit"
          >
            <Send />
            {busy ? 'Enviando…' : 'Enviar'}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
