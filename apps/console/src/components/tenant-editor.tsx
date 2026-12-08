import { type Project, WapoAuthClient } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { useState } from 'react'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { useAction } from '../hooks/use-api'
import { FormDialog } from './form-dialog'
import { ErrorNotice, Field } from './ui'

export function TenantEditor({
  tenant,
  onClose,
}: {
  tenant?: Project
  onClose: () => void
}) {
  const { admin, session, selectTenant, refreshAccess } = useSession()
  const [createdProject, setCreatedProject] = useState<string | null>(null)
  const [name, setName] = useState(tenant?.name || '')
  const save = useAction(async () => {
    if (tenant) {
      await admin.updateTenant(tenant.id, { name })

      if (session?.tenantId === tenant.id) {
        selectTenant(tenant.id, name)
      }
    } else if (permissions(session).canManagePlatform) {
      await admin.createTenant(name)
    } else if (session) {
      let project = createdProject

      if (!project) {
        const result = await new WapoAuthClient({
          baseUrl: session.url,
          apiKey: session.key,
        }).createProject(name)

        project = result.data.id
        setCreatedProject(project)
      }

      await refreshAccess(project)
    }

    onClose()
  })

  return (
    <FormDialog
      onClose={onClose}
      title={tenant ? 'Renombrar proyecto' : 'Crear proyecto'}
    >
      <form
        className="form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          save.mutate()
        }}
      >
        <Field label="Nombre del proyecto">
          <Input
            autoFocus
            maxLength={120}
            onChange={(event) => setName(event.target.value)}
            placeholder="Nombre de la organización"
            required
            value={name}
          />
        </Field>
        <ErrorNotice error={save.error} />
        <div className="flex justify-end gap-2">
          <Button
            onClick={onClose}
            type="button"
            variant="outline"
          >
            Cancelar
          </Button>
          <Button disabled={save.isPending}>
            {save.isPending
              ? 'Guardando…'
              : tenant
                ? 'Guardar cambios'
                : 'Crear proyecto'}
          </Button>
        </div>
      </form>
    </FormDialog>
  )
}
