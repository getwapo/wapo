import type { TemplateInput } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { Textarea } from '@wapo/ui/textarea'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'

export function TemplateEditor({
  connectionId,
  onClose,
}: {
  connectionId: string
  onClose: () => void
}) {
  const { client } = useSession()
  const [name, setName] = useState('')
  const [language, setLanguage] = useState('es')
  const [category, setCategory] = useState<'MARKETING' | 'UTILITY'>('UTILITY')
  const [body, setBody] = useState('')
  const [header, setHeader] = useState('')
  const [footer, setFooter] = useState('')
  const [examples, setExamples] = useState<Record<string, string>>({})
  const [advanced, setAdvanced] = useState(false)
  const [json, setJSON] = useState(
    '{\n  "name": "",\n  "language": "es",\n  "category": "UTILITY",\n  "components": [{"type": "BODY", "text": ""}]\n}',
  )
  const variables = [
    ...new Set([...body.matchAll(/\{\{(\d+)\}\}/g)].map((match) => match[1])),
  ].sort((a, b) => Number(a) - Number(b))

  function input(): TemplateInput {
    if (advanced) {
      return JSON.parse(json) as TemplateInput
    }

    const components: Record<string, unknown>[] = []

    if (header.trim()) {
      components.push({ type: 'HEADER', format: 'TEXT', text: header.trim() })
    }

    components.push({
      type: 'BODY',
      text: body,
      ...(variables.length
        ? {
            example: {
              body_text: [variables.map((key) => examples[key] || '')],
            },
          }
        : {}),
    })

    if (footer.trim()) {
      components.push({ type: 'FOOTER', text: footer.trim() })
    }

    return { name, language, category, components }
  }

  const create = useAction(async () => {
    await client.createTemplate(connectionId, input())
    onClose()
  })

  return (
    <FormDialog
      description="Se envía a Meta para revisión."
      onClose={onClose}
      title="Crear template"
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          create.mutate()
        }}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a group of toggle buttons, not a form <fieldset> */}
        <div
          aria-label="Editor de template"
          className="flex gap-2"
          role="group"
        >
          <Button
            onClick={() => setAdvanced(false)}
            size="sm"
            type="button"
            variant={advanced ? 'ghost' : 'secondary'}
          >
            Texto
          </Button>
          <Button
            onClick={() => {
              if (!advanced) {
                try {
                  setJSON(JSON.stringify(input(), null, 2))
                } catch {
                  /* Keep the current JSON when incomplete. */
                }
              }

              setAdvanced(true)
            }}
            size="sm"
            type="button"
            variant={advanced ? 'secondary' : 'ghost'}
          >
            JSON
          </Button>
        </div>
        {advanced ? (
          <Field
            hint="Admite componentes de Meta: botones, medios y autenticación."
            label="Definición del template"
          >
            <Textarea
              className="font-mono text-xs"
              onChange={(event) => setJSON(event.target.value)}
              required
              rows={15}
              value={json}
            />
          </Field>
        ) : (
          <>
            <Field
              hint="Minúsculas, números y guiones bajos."
              label="Nombre"
            >
              <Input
                maxLength={512}
                onChange={(event) => setName(event.target.value)}
                pattern="[a-z0-9_]+"
                placeholder="confirmacion_pedido"
                required
                value={name}
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Idioma">
                <Input
                  onChange={(event) => setLanguage(event.target.value)}
                  placeholder="es"
                  required
                  value={language}
                />
              </Field>
              <Field label="Categoría">
                <NativeSelect
                  onChange={(event) =>
                    setCategory(event.target.value as typeof category)
                  }
                  value={category}
                >
                  <option value="UTILITY">Utilidad</option>
                  <option value="MARKETING">Marketing</option>
                </NativeSelect>
              </Field>
            </div>
            <Field
              hint="Usá {{1}}, {{2}} para variables."
              label="Mensaje"
            >
              <Textarea
                maxLength={1024}
                onChange={(event) => setBody(event.target.value)}
                placeholder="Hola {{1}}, recibimos tu pedido {{2}}."
                required
                rows={5}
                value={body}
              />
            </Field>
            {variables.length > 0 && (
              <div className="grid gap-3 rounded-md border p-3">
                <h3 className="m-0 text-xs">Ejemplos para revisión</h3>
                {variables.map((key) => (
                  <Field
                    key={key}
                    label={`Ejemplo {{${key}}}`}
                  >
                    <Input
                      onChange={(event) =>
                        setExamples((current) => ({
                          ...current,
                          [key]: event.target.value,
                        }))
                      }
                      required
                      value={examples[key] || ''}
                    />
                  </Field>
                ))}
              </div>
            )}
            <details className="rounded-md border p-3">
              <summary className="cursor-pointer font-medium text-xs">
                Encabezado y pie opcionales
              </summary>
              <div className="mt-3 grid gap-3">
                <Field label="Encabezado">
                  <Input
                    maxLength={60}
                    onChange={(event) => setHeader(event.target.value)}
                    value={header}
                  />
                </Field>
                <Field label="Pie">
                  <Input
                    maxLength={60}
                    onChange={(event) => setFooter(event.target.value)}
                    value={footer}
                  />
                </Field>
              </div>
            </details>
            {body && (
              <div className="whitespace-pre-wrap rounded-lg border bg-muted/40 p-4 text-sm">
                {header && <strong className="mb-2 block">{header}</strong>}
                {body}
                {footer && (
                  <small className="mt-2 text-muted-foreground">{footer}</small>
                )}
              </div>
            )}
          </>
        )}
        <ErrorNotice error={create.error} />
        <div className="flex justify-end gap-2">
          <Button
            disabled={create.isPending}
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button disabled={create.isPending}>
            {create.isPending ? 'Enviando…' : 'Enviar a revisión'}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
