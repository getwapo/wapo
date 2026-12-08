import type { Customer, Page, SetupLink } from '@nubea-ecomm/wapo-sdk'
import { Link } from '@tanstack/react-router'
import { Badge } from '@wapo/ui/badge'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { ChevronDown, Info, Link2, LoaderCircle, Settings2 } from 'lucide-react'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { WhatsAppIcon } from './icons/whatsapp-icon'
import { SetupLinkHistory } from './setup-link-history'
import { SetupLinkResult } from './setup-link-result'
import { ErrorNotice, Field } from './ui'

const choices = [
  {
    id: 'both',
    title: 'Que el cliente elija',
    description:
      'El cliente decide cómo conectar su número al abrir el enlace.',
  },
  {
    id: 'coexistence',
    title: 'WhatsApp Business + API',
    description:
      'Coexistence: sigue usando la app de WhatsApp Business junto con Wapo.',
  },
  {
    id: 'dedicated',
    title: 'Solo API',
    description: 'Conexión dedicada: gestiona los mensajes a través de la API.',
  },
] as const

export function CustomerOnboarding({
  customer,
  onClose,
}: {
  customer: Customer
  onClose: () => void
}) {
  const { client } = useSession()
  const [mode, setMode] = useState<(typeof choices)[number]['id']>('both')
  const [redirect, setRedirect] = useState('')
  const [language, setLanguage] = useState<'es' | 'en'>('es')
  const [link, setLink] = useState('')
  const instance = useApi<{ data: { onboarding_ready: boolean } }>('/v1/me')
  const links = useApi<Page<SetupLink>>(
    `/v1/customers/${encodeURIComponent(customer.id)}/setup_links`,
  )
  const ready = instance.data?.data.onboarding_ready === true
  const create = useAction(async () => {
    const result = await client.createSetupLink(customer.id, {
      allowed_connection_types:
        mode === 'both' ? ['coexistence', 'dedicated'] : [mode],
      ...(redirect ? { success_redirect_url: redirect } : {}),
      language,
    })

    setLink(result.data.url || '')
  })
  const revoke = useAction((id: string) => client.revokeSetupLink(id))

  return (
    <FormDialog
      description={`Generá un enlace para que ${customer.name} autorice su cuenta.`}
      onClose={onClose}
      title={
        <span className="flex items-center gap-2">
          <WhatsAppIcon size={20} />
          Conectar WhatsApp
        </span>
      }
    >
      {instance.isLoading && (
        <p className="flex items-center gap-2 text-muted-foreground text-sm">
          <LoaderCircle className="size-4 animate-spin" />
          Comprobando disponibilidad…
        </p>
      )}
      {instance.data && !ready && (
        <div className="flex gap-3 rounded-lg border bg-muted/40 p-4">
          <Info className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
          <div className="grid gap-2">
            <p className="font-medium text-sm">
              WhatsApp aún no está habilitado
            </p>
            <p className="text-muted-foreground text-xs leading-relaxed">
              Un administrador debe completar la configuración de Meta para
              generar enlaces de conexión.
            </p>
            <Link
              className="flex items-center gap-1 font-medium text-xs"
              onClick={onClose}
              to="/settings"
            >
              <Settings2 className="size-3.5" />
              Ver configuración
            </Link>
          </div>
        </div>
      )}
      <ErrorNotice
        error={
          instance.error
            ? new Error(
                'No pudimos comprobar la disponibilidad de WhatsApp. Volvé a abrir esta ventana.',
              )
            : null
        }
      />
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate()
        }}
      >
        <fieldset className="grid gap-2">
          <legend className="mb-3 font-medium text-sm">
            Opciones disponibles en el enlace
          </legend>
          {choices.map((choice) => (
            <label
              className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${mode === choice.id ? 'border-foreground/40 bg-muted/40' : 'hover:bg-muted/30'}`}
              key={choice.id}
            >
              <input
                checked={mode === choice.id}
                className="mt-0.5 size-4 shrink-0 accent-neutral-900"
                name="connection-type"
                onChange={() => setMode(choice.id)}
                type="radio"
                value={choice.id}
              />
              <span className="grid gap-1">
                <span className="flex items-center gap-2 font-medium text-sm">
                  {choice.title}
                  {choice.id === 'both' && (
                    <Badge
                      className="text-[10px]"
                      variant="secondary"
                    >
                      Predeterminado
                    </Badge>
                  )}
                </span>
                <span className="text-muted-foreground text-xs leading-relaxed">
                  {choice.description}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <details className="rounded-lg border px-3 py-2.5">
          <summary className="flex cursor-pointer list-none items-center justify-between font-medium text-xs">
            Opciones avanzadas
            <ChevronDown className="size-3.5" />
          </summary>
          <div className="grid gap-4 pt-4 pb-1">
            <Field label="Idioma del enlace">
              <NativeSelect
                onChange={(e) => setLanguage(e.target.value as 'es' | 'en')}
                value={language}
              >
                <option value="es">Español</option>
                <option value="en">English</option>
              </NativeSelect>
            </Field>
            <Field
              hint="Opcional. El cliente vuelve a esta dirección cuando termina."
              label="Redirección al finalizar"
            >
              <Input
                onChange={(e) => setRedirect(e.target.value)}
                placeholder="https://tu-app.com/conectado"
                type="url"
                value={redirect}
              />
            </Field>
          </div>
        </details>
        <ErrorNotice
          error={
            create.error
              ? new Error(
                  'No pudimos generar el enlace. Revisá las opciones o intentá nuevamente.',
                )
              : null
          }
        />
        <div className="flex justify-end gap-2 border-t pt-4">
          <Button
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cerrar
          </Button>
          <Button disabled={!ready || create.isPending}>
            <Link2 />
            {create.isPending ? 'Generando…' : 'Generar enlace'}
          </Button>
        </div>
      </form>
      {link && (
        <SetupLinkResult
          key={link}
          url={link}
        />
      )}
      <ErrorNotice
        error={
          revoke.error
            ? new Error('No pudimos revocar el enlace. Intentá nuevamente.')
            : null
        }
      />
      <SetupLinkHistory
        busy={revoke.isPending}
        links={links.data?.data || []}
        onRevoke={(id) => revoke.mutateAsync(id)}
      />
      <ErrorNotice
        error={
          links.error
            ? new Error('No pudimos cargar los enlaces anteriores.')
            : null
        }
      />
    </FormDialog>
  )
}
