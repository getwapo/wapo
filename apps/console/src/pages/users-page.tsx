import type { ConsoleUser, Page, Project } from '@nubea-ecomm/wapo-sdk'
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
import { useSession } from '../app/session-context'
import {
  Empty,
  ErrorNotice,
  Loading,
  PageHeader,
  Status,
} from '../components/ui'
import { UserAccessEditor } from '../components/user-access-editor'
import { UserActions } from '../components/user-actions'
import { UserAvatar } from '../components/user-avatar'
import { UserEditor } from '../components/user-editor'
import { useApi } from '../hooks/use-api'
import { dateLabel } from '../lib/message-format'

export function UsersPage() {
  const { t } = useI18n()
  const { session } = useSession()
  const [editor, setEditor] = useState<ConsoleUser | 'new' | null>(null)
  const [accessUser, setAccessUser] = useState<ConsoleUser | null>(null)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const projects = useApi<Page<Project>>('/admin/v1/tenants', { admin: true })
  const users = useApi<Page<ConsoleUser>>('/admin/v1/users', { admin: true })
  const all = users.data?.data || []
  const activeCount = all.filter((user) => user.active).length
  const operatorCount = all.filter(
    (user) => user.active && user.role === 'admin' && user.all_projects,
  ).length
  const filtered = all.filter(
    (user) =>
      `${user.name} ${user.email}`
        .toLowerCase()
        .includes(search.toLowerCase()) &&
      (status === 'all' || user.active === (status === 'active')),
  )

  return (
    <>
      <PageHeader
        action={
          <Button onClick={() => setEditor('new')}>
            <Plus />
            {t('users.create')}
          </Button>
        }
        description={t('users.description')}
        title={t('users')}
      />
      <ErrorNotice error={users.error} />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
          <Input
            aria-label={t('users.search')}
            className="pl-9"
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('users.searchPlaceholder')}
            value={search}
          />
        </div>
        <div className="w-36">
          <NativeSelect
            aria-label={t('users.filterStatus')}
            onChange={(e) => setStatus(e.target.value)}
            value={status}
          >
            <option value="all">{t('common.all')}</option>
            <option value="active">{t('status.active')}</option>
            <option value="inactive">{t('status.inactive')}</option>
          </NativeSelect>
        </div>
        <span className="ml-auto text-muted-foreground text-xs">
          {all.length} {t('users').toLowerCase()} / {activeCount}{' '}
          {t('users.active')}
        </span>
      </div>
      <div className="overflow-hidden rounded-lg border">
        <Table>
          <TableHeader className="bg-muted/40">
            <TableRow>
              <TableHead className="pl-4">{t('users.user')}</TableHead>
              <TableHead>{t('users.role')}</TableHead>
              <TableHead>{t('users.access')}</TableHead>
              <TableHead>{t('common.status')}</TableHead>
              <TableHead>{t('common.created')}</TableHead>
              <TableHead className="w-12">
                <span className="sr-only">Acciones</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.map((user) => (
              <TableRow key={user.id}>
                <TableCell className="py-3 pl-4">
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      id={user.id}
                      name={user.name}
                    />
                    <div>
                      <div className="flex items-center gap-2 font-medium text-foreground">
                        {user.name}
                        {user.id === session?.user?.id && (
                          <Badge
                            className="text-[10px]"
                            variant="secondary"
                          >
                            Vos
                          </Badge>
                        )}
                      </div>
                      <span className="text-muted-foreground text-xs">
                        {user.email}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground capitalize">
                  {user.role || 'admin'}
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {user.all_projects
                    ? 'Todos'
                    : projects.data?.data
                        .filter((project) =>
                          user.project_ids?.includes(project.id),
                        )
                        .map((project) => project.name)
                        .join(', ') || t('users.noAccess')}
                </TableCell>
                <TableCell>
                  {user.invitation_pending ? (
                    <Badge variant="outline">
                      {t('users.invitationPending')}
                    </Badge>
                  ) : (
                    <Status value={user.active ? 'active' : 'inactive'} />
                  )}
                </TableCell>
                <TableCell className="text-muted-foreground text-xs">
                  {dateLabel(user.created_at)}
                </TableCell>
                <TableCell>
                  <UserActions
                    lastActive={
                      user.active &&
                      user.role === 'admin' &&
                      user.all_projects &&
                      operatorCount === 1
                    }
                    onAccess={() => setAccessUser(user)}
                    onReset={() => setEditor(user)}
                    user={user}
                  />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {users.isLoading ? (
          <Loading variant="table" />
        ) : (
          !filtered.length && (
            <Empty title={all.length ? t('noResults') : t('users.none')}>
              {t('noResults')}
            </Empty>
          )
        )}
      </div>
      <p className="mt-3 text-muted-foreground text-xs">
        {t('users.permissionsHint')}
      </p>
      {accessUser && (
        <UserAccessEditor
          onClose={() => setAccessUser(null)}
          user={accessUser}
        />
      )}
      {editor && (
        <UserEditor
          onClose={() => setEditor(null)}
          user={editor === 'new' ? undefined : editor}
        />
      )}
    </>
  )
}
