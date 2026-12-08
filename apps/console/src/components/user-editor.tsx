import type { ConsoleUser } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { PasswordInput } from './password-input'
import { ErrorNotice, Field, Loading } from './ui'
import { UserAccessFields, type UserAccessValue } from './user-access-fields'

export function UserEditor({
  user,
  onClose,
}: {
  user?: ConsoleUser
  onClose: () => void
}) {
  const { admin, session, disconnect } = useSession()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [access, setAccess] = useState<UserAccessValue>({
    role: 'member',
    all_projects: false,
    project_ids: session?.tenantId ? [session.tenantId] : [],
  })
  const [password, setPassword] = useState('')
  const emailSettings = useApi<{ data: { smtp_configured: boolean } }>(
    '/admin/v1/settings/email',
    { admin: true },
  )
  const invitesByEmail = !user && emailSettings.data?.data.smtp_configured
  const save = useAction(async () => {
    if (user) {
      await admin.updateUser(user.id, { password })

      if (user.id === session?.user?.id) {
        disconnect()
      }
    } else {
      await admin.createUser({
        name,
        email,
        ...(invitesByEmail ? {} : { password }),
        ...access,
      })
    }

    onClose()
  })

  if (!user && emailSettings.isLoading) {
    return (
      <FormDialog
        description="Verificando la configuración de email…"
        onClose={onClose}
        title="Invitar usuario"
      >
        <Loading variant="settings" />
      </FormDialog>
    )
  }

  if (!user && emailSettings.error) {
    return (
      <FormDialog
        description="No pudimos comprobar si el servidor puede enviar invitaciones."
        onClose={onClose}
        title="Invitar usuario"
      >
        <ErrorNotice error={emailSettings.error} />
      </FormDialog>
    )
  }

  return (
    <FormDialog
      description={
        user?.email ||
        (invitesByEmail
          ? 'Le enviaremos un email para que acepte la invitación y cree su contraseña.'
          : 'SMTP no está configurado; definí una contraseña inicial manualmente.')
      }
      onClose={onClose}
      title={user ? 'Cambiar contraseña' : 'Invitar usuario'}
    >
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        {!user && (
          <>
            <Field label="Nombre del usuario">
              <Input
                autoFocus
                maxLength={120}
                onChange={(e) => setName(e.target.value)}
                required
                value={name}
              />
            </Field>
            <Field label="Email del usuario">
              <Input
                onChange={(e) => setEmail(e.target.value)}
                required
                type="email"
                value={email}
              />
            </Field>
          </>
        )}
        {(user || !invitesByEmail) && (
          <Field
            hint="Entre 12 y 72 caracteres. Cambiarla cierra las sesiones existentes."
            label={user ? 'Contraseña nueva' : 'Contraseña inicial'}
          >
            <PasswordInput
              autoComplete="new-password"
              maxLength={72}
              minLength={12}
              onChange={(e) => setPassword(e.target.value)}
              required
              strength
              value={password}
            />
          </Field>
        )}
        {!user && (
          <UserAccessFields
            onChange={setAccess}
            value={access}
          />
        )}
        <ErrorNotice error={save.error} />
        <div className="flex justify-end gap-2">
          <Button
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button
            disabled={
              save.isPending ||
              !(user || access.all_projects || access.project_ids.length)
            }
          >
            {save.isPending
              ? 'Guardando…'
              : invitesByEmail
                ? 'Enviar invitación'
                : 'Guardar usuario'}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
