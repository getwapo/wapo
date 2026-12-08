import type { Connection, Page } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Checkbox } from '@wapo/ui/checkbox'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'

const availableEvents = [
  'message.sent',
  'whatsapp.template.status_changed',
  'whatsapp.template.category_changed',
  'whatsapp.template.category_change_scheduled',
  'whatsapp.template.quality_changed',
  'whatsapp.message.received',
  'whatsapp.message.sent',
  'whatsapp.message.delivered',
  'whatsapp.message.read',
  'whatsapp.message.failed',
  'whatsapp.phone_number.created',
  'whatsapp.phone_number.deleted',
  'whatsapp.history.received',
  'whatsapp.contacts.received',
  'whatsapp.contact.marketing_preference_changed',
  'whatsapp.account.updated',
]

export function WebhookEditor({ onClose }: { onClose: () => void }) {
  const { client } = useSession()
  const [url, setUrl] = useState('')
  const [secret, setSecret] = useState('')
  const [connection, setConnection] = useState('')
  const [events, setEvents] = useState<string[]>(['whatsapp.message.received'])
  const connections = useApi<Page<Connection>>('/v1/connections')
  const create = useAction(async () => {
    if (!events.length) {
      throw new Error('Elegí al menos un evento.')
    }

    await client.createWebhook({
      url,
      secret_key: secret,
      events,
      ...(connection ? { connection_id: connection } : {}),
    })
    setSecret('')
    onClose()
  })

  return (
    <FormDialog
      onClose={onClose}
      title="Nuevo webhook"
    >
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate()
        }}
      >
        <Field label="URL del receptor">
          <Input
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://tu-app.com/webhooks/wapo"
            required
            type="url"
            value={url}
          />
        </Field>
        <Field label="Secreto para firmas HMAC">
          <Input
            autoComplete="off"
            minLength={16}
            onChange={(e) => setSecret(e.target.value)}
            required
            type="password"
            value={secret}
          />
        </Field>
        <Field label="Alcance">
          <NativeSelect
            onChange={(e) => setConnection(e.target.value)}
            value={connection}
          >
            <option value="">Todo el proyecto</option>
            {connections.data?.data.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.name || c.id}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <fieldset className="event-options">
          <legend>Eventos</legend>
          {availableEvents.map((event) => (
            // biome-ignore lint/a11y/noLabelWithoutControl: the Checkbox below renders the control (button role="checkbox")
            <label key={event}>
              <Checkbox
                checked={events.includes(event)}
                onCheckedChange={(checked) =>
                  setEvents((current) =>
                    checked === true
                      ? [...current, event]
                      : current.filter((v) => v !== event),
                  )
                }
              />
              <code>{event}</code>
            </label>
          ))}
        </fieldset>
        <ErrorNotice error={create.error || connections.error} />
        <Button
          disabled={create.isPending}
          size="default"
          variant="default"
        >
          {create.isPending ? 'Creando…' : 'Crear webhook'}
        </Button>
      </form>
    </FormDialog>
  )
}
