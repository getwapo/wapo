import type { Customer } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { Textarea } from '@wapo/ui/textarea'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'

export function CustomerEditor({
  customer,
  onClose,
}: {
  customer?: Customer
  onClose: () => void
}) {
  const { client } = useSession()
  const [name, setName] = useState(customer?.name || '')
  const [external, setExternal] = useState(customer?.external_customer_id || '')
  const [email, setEmail] = useState(customer?.email || '')
  const [metadata, setMetadata] = useState(
    JSON.stringify(customer?.metadata || {}, null, 2),
  )
  const save = useAction(async () => {
    const parsed: unknown = JSON.parse(metadata)

    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      throw new Error('Metadata debe ser un objeto JSON.')
    }

    const input = {
      name,
      external_customer_id: external,
      email,
      metadata: parsed as Record<string, unknown>,
    }

    if (customer) {
      await client.updateCustomer(customer.id, input)
    } else {
      await client.createCustomer(input)
    }

    onClose()
  })

  return (
    <FormDialog
      onClose={onClose}
      title={customer ? 'Editar customer' : 'Nuevo customer'}
    >
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <Field label="Nombre">
          <Input
            autoFocus
            onChange={(e) => setName(e.target.value)}
            required
            value={name}
          />
        </Field>
        <div className="form-grid">
          <Field label="ID externo">
            <Input
              onChange={(e) => setExternal(e.target.value)}
              placeholder="store-123"
              value={external}
            />
          </Field>
          <Field label="Email">
            <Input
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              value={email}
            />
          </Field>
        </div>
        <Field label="Metadata (JSON)">
          <Textarea
            className="code-input"
            onChange={(e) => setMetadata(e.target.value)}
            rows={5}
            value={metadata}
          />
        </Field>
        <ErrorNotice error={save.error} />
        <div className="row-actions">
          <Button
            onClick={onClose}
            size="default"
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button
            disabled={save.isPending}
            size="default"
            variant="default"
          >
            {save.isPending ? 'Guardando…' : 'Guardar customer'}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
