import type { Page, Project } from '@nubea-ecomm/wapo-sdk'
import { useNavigate } from '@tanstack/react-router'
import { Badge } from '@wapo/ui/badge'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@wapo/ui/table'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { ProjectAvatar } from '../components/project-avatar'
import { TenantActions } from '../components/tenant-actions'
import { TenantEditor } from '../components/tenant-editor'
import {
  Empty,
  ErrorNotice,
  Loading,
  PageHeader,
  Status,
} from '../components/ui'
import { useApi } from '../hooks/use-api'
import { dateLabel } from '../lib/message-format'

export function TenantsPage() {
  const { t } = useI18n()
  const { session, selectTenant } = useSession()
  const navigate = useNavigate()
  const [editor, setEditor] = useState<Project | 'new' | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const tenants = useApi<Page<Project>>('/admin/v1/tenants', {
    admin: true,
    enabled: session?.role === 'operator',
  })
  const all = tenants.data?.data || []
  const filtered = all.filter(
    (tenant) =>
      `${tenant.name} ${tenant.id}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === 'all' || status === tenant.status),
  )

  function openTenant(tenant: Project) {
    selectTenant(tenant.id, tenant.name)
    void navigate({ to: '/' })
  }

  if (session?.role !== 'operator') {
    return <Empty title="Acceso de administrador requerido" />
  }

  return (
    <>
      <PageHeader
        action={
          <Button onClick={() => setEditor('new')}>
            <Plus />
            {t('projects.new')}
          </Button>
        }
        description={t('projects.description')}
        readOnlyAction
        title={t('projects')}
      />
      <ErrorNotice error={tenants.error} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            aria-label={t('projects.search')}
            className="pl-9"
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t('projects.searchPlaceholder')}
            value={search}
          />
        </div>
        <div className="w-40">
          <NativeSelect
            aria-label={t('projects.filterStatus')}
            onChange={(event) => setStatus(event.target.value)}
            value={status}
          >
            <option value="all">{t('common.all')}</option>
            <option value="active">{t('projects.active')}</option>
            <option value="suspended">{t('projects.suspended')}</option>
          </NativeSelect>
        </div>
        <span className="ml-auto text-muted-foreground text-xs">
          {all.length} {t('projects').toLowerCase()} /{' '}
          {all.filter((tenant) => tenant.status === 'active').length}{' '}
          {t('projects.active').toLowerCase()}
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="pl-4">{t('project')}</TableHead>
              <TableHead>{t('common.status')}</TableHead>
              <TableHead>{t('projects.activeKeys')}</TableHead>
              <TableHead>{t('common.created')}</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((tenant) => (
              <TableRow key={tenant.id}>
                <TableCell className="py-3 pl-4">
                  <div className="flex items-center gap-3">
                    <ProjectAvatar
                      logoUrl={tenant.logo_url}
                      name={tenant.name}
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <button
                          className="text-left font-medium text-foreground text-sm hover:underline disabled:no-underline"
                          disabled={tenant.status !== 'active'}
                          onClick={() => openTenant(tenant)}
                          type="button"
                        >
                          {tenant.name}
                        </button>
                        {session?.tenantId === tenant.id && (
                          <Badge
                            className="text-[10px]"
                            variant="secondary"
                          >
                            {t('common.current')}
                          </Badge>
                        )}
                      </div>
                      <code className="text-[11px] text-muted-foreground">
                        {tenant.id}
                      </code>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <Status value={tenant.status} />
                </TableCell>
                <TableCell className="text-muted-foreground tabular-nums">
                  {tenant.active_keys ?? 0}
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {dateLabel(tenant.created_at)}
                </TableCell>
                <TableCell>
                  {permissions(session).canManagePlatform ? (
                    <TenantActions
                      onConfigure={() => {
                        selectTenant(tenant.id, tenant.name)
                        void navigate({ to: '/settings' })
                      }}
                      onOpen={() => openTenant(tenant)}
                      onRename={() => setEditor(tenant)}
                      tenant={tenant}
                    />
                  ) : (
                    <Button
                      disabled={tenant.status !== 'active'}
                      onClick={() => openTenant(tenant)}
                      size="sm"
                      variant="ghost"
                    >
                      Abrir
                    </Button>
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {tenants.isLoading ? (
          <Loading variant="table" />
        ) : (
          !filtered.length && (
            <Empty title={all.length ? t('noResults') : t('projects.first')}>
              {all.length ? t('noResults') : t('projects.firstDescription')}
            </Empty>
          )
        )}
      </div>
      {editor && (
        <TenantEditor
          key={editor === 'new' ? 'new' : editor.id}
          onClose={() => setEditor(null)}
          tenant={editor === 'new' ? undefined : editor}
        />
      )}
    </>
  )
}
