import type { Page, Project, UserRole } from '@nubea-ecomm/wapo-sdk'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { useState } from 'react'
import { useApi } from '../hooks/use-api'
import { ProjectAvatar } from './project-avatar'
import { ErrorNotice, Field, Loading } from './ui'

export interface UserAccessValue {
  all_projects: boolean
  project_ids: string[]
  role: UserRole
}

export function UserAccessFields({
  value,
  onChange,
}: {
  value: UserAccessValue
  onChange: (value: UserAccessValue) => void
}) {
  const projects = useApi<Page<Project>>('/admin/v1/tenants', { admin: true })
  const [search, setSearch] = useState('')
  const filtered = (projects.data?.data || []).filter((project) =>
    project.name.toLowerCase().includes(search.toLowerCase()),
  )

  return (
    <div className="grid gap-4">
      <Field label="Rol">
        <NativeSelect
          onChange={(event) =>
            onChange({ ...value, role: event.target.value as UserRole })
          }
          value={value.role}
        >
          <option value="member">Member</option>
          <option value="viewer">Viewer</option>
          <option value="billing">Billing</option>
          <option value="admin">Admin</option>
        </NativeSelect>
      </Field>
      <p className="-mt-2 text-muted-foreground text-xs">
        {
          {
            admin: 'Administra los proyectos asignados.',
            member: 'Gestiona mensajes, customers, conexiones y webhooks.',
            viewer: 'Acceso de lectura. No puede crear claves de API.',
            billing: 'Consulta el resumen y los datos del proyecto.',
          }[value.role]
        }
      </p>
      <Field label="Acceso a proyectos">
        <NativeSelect
          onChange={(event) =>
            onChange({ ...value, all_projects: event.target.value === 'all' })
          }
          value={value.all_projects ? 'all' : 'selected'}
        >
          <option value="selected">Elegir proyectos</option>
          <option value="all">Todos los proyectos</option>
        </NativeSelect>
      </Field>
      {value.all_projects ? (
        <p className="text-muted-foreground text-xs">
          Incluye los proyectos que se creen en el futuro.
          {value.role === 'admin' &&
            ' Puede administrar usuarios y proyectos de toda la plataforma.'}
        </p>
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <div className="border-b p-2">
            <Input
              aria-label="Buscar proyectos para el usuario"
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Buscar proyecto…"
              value={search}
            />
          </div>
          <div className="max-h-48 overflow-y-auto p-1">
            {projects.isLoading && <Loading />}
            {filtered.map((project) => (
              <label
                className="flex cursor-pointer items-center gap-3 rounded-md px-2 py-2 hover:bg-accent"
                key={project.id}
              >
                <input
                  aria-label={project.name}
                  checked={value.project_ids.includes(project.id)}
                  className="size-4 shrink-0"
                  onChange={(event) =>
                    onChange({
                      ...value,
                      project_ids: event.target.checked
                        ? [...value.project_ids, project.id]
                        : value.project_ids.filter((id) => id !== project.id),
                    })
                  }
                  type="checkbox"
                />
                <ProjectAvatar
                  logoUrl={project.logo_url}
                  name={project.name}
                />
                <span className="truncate text-sm">{project.name}</span>
              </label>
            ))}
            {!(projects.isLoading || filtered.length) && (
              <p className="p-3 text-muted-foreground text-xs">
                Sin proyectos.
              </p>
            )}
          </div>
          <p className="border-t px-3 py-2 text-muted-foreground text-xs">
            {value.project_ids.length} seleccionados
          </p>
        </div>
      )}
      <ErrorNotice error={projects.error} />
    </div>
  )
}
