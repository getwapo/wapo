import type { Page, Project } from '@nubea-ecomm/wapo-sdk'
import { Button } from '@wapo/ui/button'
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@wapo/ui/command'
import { Popover, PopoverContent, PopoverTrigger } from '@wapo/ui/popover'
import { Check, ChevronsUpDown } from 'lucide-react'
import { useState } from 'react'
import { useSession } from '../app/session-context'
import { useApi } from '../hooks/use-api'
import { ProjectAvatar } from './project-avatar'

export function TenantPicker() {
  const { session, selectTenant } = useSession()
  const [open, setOpen] = useState(false)
  const tenants = useApi<Page<Project>>('/admin/v1/tenants', {
    admin: true,
    enabled: session?.role === 'operator',
  })
  const projectSettings = useApi<{ data: Project }>('/v1/project', {
    enabled: session?.role !== 'operator',
  })
  const activeProject = tenants.data?.data.find(
    (project) => project.id === session?.tenantId,
  )

  if (session?.role !== 'operator') {
    return (
      <div className="workspace-picker">
        <ProjectAvatar
          logoUrl={projectSettings.data?.data.logo_url}
          name={session?.tenantName || ''}
        />
        <span className="truncate text-sm">{session?.tenantName}</span>
      </div>
    )
  }

  return (
    <Popover
      onOpenChange={setOpen}
      open={open}
    >
      <PopoverTrigger asChild>
        <Button
          aria-controls="tenant-options"
          aria-expanded={open}
          aria-label="Proyecto activo"
          className="tenant-picker-trigger"
          role="combobox"
          variant="outline"
        >
          <ProjectAvatar
            logoUrl={activeProject?.logo_url}
            name={session.tenantName}
          />
          <span className="min-w-0 flex-1 truncate text-left">
            {session.tenantName || 'Elegí un proyecto'}
          </span>
          <ChevronsUpDown className="size-3.5 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-80 max-w-[calc(100vw-2rem)] p-0"
      >
        <Command
          filter={(value, search) =>
            value.toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0
          }
        >
          <CommandInput
            aria-label="Buscar proyecto"
            placeholder="Buscar proyecto…"
          />
          <CommandList id="tenant-options">
            <CommandEmpty>
              {tenants.isLoading
                ? 'Cargando proyectos…'
                : tenants.error
                  ? 'No se pudieron cargar los proyectos.'
                  : 'No se encontraron proyectos.'}
            </CommandEmpty>
            <CommandGroup heading="Proyectos">
              {tenants.data?.data
                .filter((tenant) => tenant.status === 'active')
                .map((tenant) => (
                  <CommandItem
                    key={tenant.id}
                    onSelect={() => {
                      selectTenant(tenant.id, tenant.name)
                      setOpen(false)
                    }}
                    value={`${tenant.name} ${tenant.id}`}
                  >
                    <ProjectAvatar
                      logoUrl={tenant.logo_url}
                      name={tenant.name}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate">{tenant.name}</span>
                    </span>
                    {tenant.id === session.tenantId && (
                      <Check className="ml-auto size-4" />
                    )}
                  </CommandItem>
                ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
