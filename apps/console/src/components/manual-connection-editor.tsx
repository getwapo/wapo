import type { Customer, Page } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { WhatsAppIcon } from './icons/whatsapp-icon'
import { ErrorNotice, Field } from './ui'

export function ManualConnectionEditor({ onClose }: { onClose: () => void }) {
  const { client } = useSession()
  const [name, setName] = useState('')
  const [customer, setCustomer] = useState('')
  const [phone, setPhone] = useState('')
  const [waba, setWaba] = useState('')
  const [token, setToken] = useState('')
  const customers = useApi<Page<Customer>>('/v1/customers')
  const create = useAction(async () => {
    await client.createConnection({
      channel: 'whatsapp',
      name,
      ...(customer ? { customer_id: customer } : {}),
      external_id: phone,
      business_account_id: waba,
      access_token: token,
    })
    setToken('')
    onClose()
  })

  return (
    <FormDialog
      description="Conectá un número de WhatsApp que ya esté configurado en Meta."
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <WhatsAppIcon size={20} />
          Conexión manual de WhatsApp
        </span>
      }
    >
      <form
        className="form-stack"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate()
        }}
      >
        <div>
          <Field label="Nombre">
            <Input
              autoFocus
              onChange={(e) => setName(e.target.value)}
              required
              value={name}
            />
          </Field>
        </div>
        <Field label="Customer">
          <NativeSelect
            onChange={(e) => setCustomer(e.target.value)}
            value={customer}
          >
            <option value="">Conexión del proyecto</option>
            {customers.data?.data.map((c) => (
              <option
                key={c.id}
                value={c.id}
              >
                {c.name}
              </option>
            ))}
          </NativeSelect>
        </Field>

        <Field label="Phone Number ID de Meta">
          <Input
            onChange={(e) => setPhone(e.target.value)}
            pattern="[0-9]+"
            required
            value={phone}
          />
        </Field>
        <Field label="WhatsApp Business Account ID">
          <Input
            onChange={(e) => setWaba(e.target.value)}
            pattern="[0-9]+"
            required
            value={waba}
          />
        </Field>
        <Field
          hint="Se verifica con Meta y se guarda cifrado."
          label="Access token de Meta"
        >
          <Input
            autoComplete="off"
            onChange={(e) => setToken(e.target.value)}
            required
            type="password"
            value={token}
          />
        </Field>
        <p className="hint">
          Para autorizar un número nuevo o Coexistence, generá un enlace desde
          Customers.
        </p>

        <ErrorNotice error={create.error} />
        <ErrorNotice error={customers.error} />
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
            disabled={create.isPending}
            size="default"
            variant="default"
          >
            <WhatsAppIcon />
            {create.isPending ? 'Conectando…' : 'Conectar WhatsApp'}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
