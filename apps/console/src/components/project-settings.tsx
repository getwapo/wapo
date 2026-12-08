import type { ProjectSettings as Project } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { Building2, Save, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { useAction, useApi } from '../hooks/use-api'
import { ProjectBrandingPreview } from './project-branding-preview'
import { ErrorNotice, Field, Loading, Panel } from './ui'

export function ProjectSettings() {
  const { session } = useSession()
  const settings = useApi<{ data: Project }>('/v1/project')

  if (!session?.tenantId) {
    return (
      <Panel title="Proyecto">
        <p className="muted">Seleccioná un proyecto.</p>
      </Panel>
    )
  }

  if (settings.isLoading) {
    return (
      <Panel title="Proyecto">
        <Loading variant="settings" />
      </Panel>
    )
  }

  if (!settings.data) {
    return <ErrorNotice error={settings.error} />
  }

  return (
    <ProjectSettingsForm
      key={`${session.id}:${settings.data.data.name}`}
      project={settings.data.data}
    />
  )
}

function ProjectSettingsForm({ project }: { project: Project }) {
  const { client, selectTenant, session } = useSession()
  const { canManageProject } = permissions(session)
  const [name, setName] = useState(project.name)
  const [branding, setBranding] = useState(project.branding)
  const [fileError, setFileError] = useState<unknown>(null)
  const [reading, setReading] = useState(false)
  const [saved, setSaved] = useState(false)
  const save = useAction(async () => {
    await client.updateProject({ name: name.trim(), branding })
    selectTenant(project.id, name.trim())
    setSaved(true)
  })
  const changed =
    name.trim() !== project.name ||
    JSON.stringify(branding) !== JSON.stringify(project.branding)

  function updateBranding(patch: Partial<Project['branding']>) {
    setBranding((current) => ({ ...current, ...patch }))
    setSaved(false)
  }

  return (
    <form
      className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_340px]"
      onSubmit={(event) => {
        event.preventDefault()

        if (canManageProject) {
          save.mutate()
        }
      }}
    >
      <fieldset
        className="min-w-0"
        disabled={!canManageProject}
      >
        <Panel title="General">
          <Field label="Nombre del proyecto">
            <Input
              maxLength={120}
              onChange={(event) => {
                setName(event.target.value)
                setSaved(false)
              }}
              required
              value={name}
            />
          </Field>
          <p className="mt-3 text-muted-foreground text-xs">
            Aparece en la consola y en los enlaces de conexión.
          </p>
        </Panel>
        <Panel title="Identidad del enlace">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex size-16 items-center justify-center overflow-hidden rounded-lg border bg-muted">
              {branding.logo_data_url ? (
                <img
                  alt="Logo del proyecto"
                  className="size-full object-contain p-1"
                  height={64}
                  src={branding.logo_data_url}
                  width={64}
                />
              ) : (
                <Building2 className="size-6 text-muted-foreground" />
              )}
            </div>
            <div className="grid gap-2">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-md border bg-background px-3 py-2 font-medium text-sm">
                <Upload className="size-4" />
                {reading ? 'Cargando…' : 'Subir logo'}
                <input
                  accept="image/png,image/jpeg"
                  aria-label="Subir logo"
                  className="sr-only"
                  disabled={reading || save.isPending}
                  onChange={(event) => {
                    const file = event.target.files?.[0]

                    event.target.value = ''

                    if (!file) {
                      return
                    }

                    setFileError(null)

                    if (
                      !['image/png', 'image/jpeg'].includes(file.type) ||
                      file.size > 5 * 1024 * 1024
                    ) {
                      setFileError(new Error('Usá PNG o JPG de hasta 5 MB.'))

                      return
                    }

                    setReading(true)
                    const reader = new FileReader()

                    reader.onload = () => {
                      updateBranding({ logo_data_url: String(reader.result) })
                      setReading(false)
                    }
                    reader.onerror = () => {
                      setFileError(new Error('No se pudo leer el archivo.'))
                      setReading(false)
                    }
                    reader.readAsDataURL(file)
                  }}
                  type="file"
                />
              </label>
              <span className="text-muted-foreground text-xs">
                PNG o JPG. Hasta 5 MB.
              </span>
            </div>
            {branding.logo_data_url && (
              <Button
                onClick={() => updateBranding({ logo_data_url: '' })}
                size="sm"
                type="button"
                variant="ghost"
              >
                <Trash2 />
                Quitar logo
              </Button>
            )}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <Field label="Color de acento">
              <div className="flex items-center gap-2">
                <Input
                  aria-label="Color de acento"
                  className="w-12 p-1"
                  onChange={(event) =>
                    updateBranding({ accent_color: event.target.value })
                  }
                  type="color"
                  value={branding.accent_color}
                />
                <code className="text-muted-foreground text-xs">
                  {branding.accent_color}
                </code>
              </div>
            </Field>
            <Field label="Tema del enlace">
              <NativeSelect
                onChange={(event) =>
                  updateBranding({
                    theme: event.target.value as 'light' | 'dark',
                  })
                }
                value={branding.theme}
              >
                <option value="light">Claro</option>
                <option value="dark">Oscuro</option>
              </NativeSelect>
            </Field>
          </div>
        </Panel>
        <ErrorNotice error={fileError || save.error} />
        <div className="mb-5 flex items-center justify-between gap-3">
          <p
            className="text-muted-foreground text-xs"
            role="status"
          >
            {save.isPending
              ? 'Guardando…'
              : saved
                ? 'Cambios guardados.'
                : 'Los cambios se aplican a todos los enlaces del proyecto.'}
          </p>
          <Button
            className={canManageProject ? undefined : 'hidden'}
            disabled={!(changed && name.trim()) || reading || save.isPending}
          >
            <Save />
            {save.isPending ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </div>
      </fieldset>
      <ProjectBrandingPreview
        branding={branding}
        name={name}
      />
    </form>
  )
}
