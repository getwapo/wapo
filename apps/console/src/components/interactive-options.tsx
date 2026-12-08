import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { Plus, Trash2 } from 'lucide-react'
import type { InteractiveDraft } from '../lib/interactive-message'
import { Field } from './ui'

export function InteractiveOptions({
  draft,
  change,
  disabled,
}: {
  draft: InteractiveDraft
  change: (patch: Partial<InteractiveDraft>) => void
  disabled: boolean
}) {
  if (draft.kind === 'contacts') {
    return (
      <div className="grid gap-4">
        <Field label="Nombre del contacto">
          <Input
            maxLength={100}
            onChange={(e) => change({ name: e.target.value })}
            required
            value={draft.name}
          />
        </Field>
        <Field label="Teléfono">
          <Input
            onChange={(e) => change({ phone: e.target.value })}
            placeholder="+54 9 11…"
            required
            value={draft.phone}
          />
        </Field>
        <Field label="Email (opcional)">
          <Input
            onChange={(e) => change({ email: e.target.value })}
            type="email"
            value={draft.email}
          />
        </Field>
        <p className="text-muted-foreground text-xs">
          Se enviará una tarjeta de contacto que el destinatario podrá guardar.
        </p>
      </div>
    )
  }

  return (
    <>
      {draft.kind !== 'button' && (
        <Field label="Texto del botón">
          <Input
            maxLength={draft.kind === 'flow' ? 30 : 20}
            onChange={(e) => change({ label: e.target.value })}
            required
            value={draft.label}
          />
        </Field>
      )}
      {draft.kind === 'cta_url' && (
        <Field label="URL de destino">
          <Input
            onChange={(e) => change({ url: e.target.value })}
            placeholder="https://…"
            required
            type="url"
            value={draft.url}
          />
        </Field>
      )}
      {draft.kind === 'flow' && (
        <>
          <Field label="ID del Flow publicado">
            <Input
              inputMode="numeric"
              onChange={(e) => change({ flowId: e.target.value })}
              required
              value={draft.flowId}
            />
          </Field>
          <Field label="Pantalla inicial (opcional)">
            <Input
              onChange={(e) => change({ screen: e.target.value })}
              placeholder="FIRST_ENTRY_SCREEN"
              value={draft.screen}
            />
          </Field>
          <p className="text-muted-foreground text-xs">
            El Flow debe estar publicado en la cuenta de WhatsApp de esta
            conexión.
          </p>
        </>
      )}
      {(draft.kind === 'button' || draft.kind === 'list') && (
        <>
          {draft.kind === 'list' && (
            <Field label="Título de la sección">
              <Input
                maxLength={24}
                onChange={(e) => change({ section: e.target.value })}
                required
                value={draft.section}
              />
            </Field>
          )}
          <div className="flex items-center justify-between">
            <span className="font-medium text-sm">
              {draft.kind === 'button'
                ? 'Botones de respuesta'
                : 'Opciones de la lista'}{' '}
              ({draft.choices.length}/{draft.kind === 'button' ? 3 : 10})
            </span>
            <Button
              disabled={
                disabled ||
                draft.choices.length >= (draft.kind === 'button' ? 3 : 10)
              }
              onClick={() =>
                change({
                  choices: [
                    ...draft.choices,
                    { id: crypto.randomUUID(), title: '', description: '' },
                  ],
                })
              }
              size="sm"
              type="button"
              variant="outline"
            >
              <Plus /> Agregar
            </Button>
          </div>
          {draft.choices.map((choice, index) => (
            <div
              className="grid gap-2 rounded-lg border p-3"
              key={choice.id}
            >
              <div className="flex gap-2">
                <Input
                  aria-label={`Opción ${index + 1}`}
                  maxLength={draft.kind === 'button' ? 20 : 24}
                  onChange={(e) =>
                    change({
                      choices: draft.choices.map((item) =>
                        item.id === choice.id
                          ? { ...item, title: e.target.value }
                          : item,
                      ),
                    })
                  }
                  placeholder={`Opción ${index + 1}`}
                  required
                  value={choice.title}
                />
                <Button
                  aria-label={`Eliminar opción ${index + 1}`}
                  disabled={disabled || draft.choices.length === 1}
                  onClick={() =>
                    change({
                      choices: draft.choices.filter(
                        (item) => item.id !== choice.id,
                      ),
                    })
                  }
                  size="icon"
                  type="button"
                  variant="ghost"
                >
                  <Trash2 />
                </Button>
              </div>
              {draft.kind === 'list' && (
                <Input
                  aria-label={`Descripción ${index + 1}`}
                  maxLength={72}
                  onChange={(e) =>
                    change({
                      choices: draft.choices.map((item) =>
                        item.id === choice.id
                          ? { ...item, description: e.target.value }
                          : item,
                      ),
                    })
                  }
                  placeholder="Descripción opcional"
                  value={choice.description}
                />
              )}
            </div>
          ))}
        </>
      )}
    </>
  )
}
