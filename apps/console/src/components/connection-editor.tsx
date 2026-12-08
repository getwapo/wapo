import type { Customer, Page } from '@nubea-ecomm/wapo-sdk'
import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { NativeSelect } from '@wapo/ui/native-select'
import { ArrowRight, ChevronRight, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useApi } from '../hooks/use-api'
import { CustomerOnboarding } from './customer-onboarding'
import { FormDialog } from './form-dialog'
import { WhatsAppIcon } from './icons/whatsapp-icon'
import { ManualConnectionEditor } from './manual-connection-editor'
import { ErrorNotice, Field } from './ui'

export function ConnectionEditor({ onClose }: { onClose: () => void }) {
  const [manual, setManual] = useState(false)
  const [customerId, setCustomerId] = useState('')
  const [connecting, setConnecting] = useState(false)
  const customers = useApi<Page<Customer>>('/v1/customers')
  const selected = customers.data?.data.find(
    (customer) => customer.id === customerId,
  )

  if (manual) {
    return <ManualConnectionEditor onClose={onClose} />
  }

  if (connecting && selected) {
    return (
      <CustomerOnboarding
        customer={selected}
        onClose={onClose}
      />
    )
  }

  return (
    <FormDialog
      description="Generá un enlace para que el cliente autorice su cuenta con Meta."
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <WhatsAppIcon size={20} />
          Conectar WhatsApp
        </span>
      }
    >
      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault()
          setConnecting(true)
        }}
      >
        <Field label="Customer">
          <NativeSelect
            disabled={customers.isLoading}
            onChange={(event) => setCustomerId(event.target.value)}
            required
            value={customerId}
          >
            <option value="">
              {customers.isLoading
                ? 'Cargando customers…'
                : 'Seleccioná un customer'}
            </option>
            {customers.data?.data.map((customer) => (
              <option
                key={customer.id}
                value={customer.id}
              >
                {customer.name}
              </option>
            ))}
          </NativeSelect>
        </Field>
        {!(
          customers.isLoading ||
          customers.error ||
          customers.data?.data.length
        ) && (
          <p className="text-muted-foreground text-sm">
            Creá un customer para identificar al negocio que va a conectar su
            número.{' '}
            <Link
              className="font-medium text-foreground underline underline-offset-4"
              onClick={onClose}
              to="/customers"
            >
              Ir a Customers
            </Link>
          </p>
        )}
        <ErrorNotice error={customers.error} />
        <p className="text-muted-foreground text-xs leading-relaxed">
          El cliente elige el tipo de conexión y autoriza su cuenta en Meta.
        </p>
        <div className="flex justify-end gap-2">
          <Button
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button disabled={!selected}>
            Continuar
            <ArrowRight />
          </Button>
        </div>
      </form>
      <div className="border-t pt-4">
        <Button
          aria-label="Conexión manual"
          className="h-auto w-full justify-start gap-3 whitespace-normal rounded-lg border px-3 py-3 text-left"
          onClick={() => setManual(true)}
          type="button"
          variant="ghost"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
            <KeyRound />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-sm">
              Usar credenciales de Meta
            </span>
            <span className="mt-0.5 block font-normal text-muted-foreground text-xs">
              Para un número ya configurado en Cloud API.
            </span>
          </span>
          <ChevronRight className="text-muted-foreground" />
        </Button>
      </div>
    </FormDialog>
  )
}
