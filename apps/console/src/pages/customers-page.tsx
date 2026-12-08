import type { Customer } from '@nubea-ecomm/wapo-sdk'
import { useNavigate } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { Input } from '@wapo/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@wapo/ui/table'
import { Building2, Pencil, Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { CustomerEditor } from '../components/customer-editor'
import { CustomerOnboarding } from '../components/customer-onboarding'
import { WhatsAppIcon } from '../components/icons/whatsapp-icon'
import { ResourceActions } from '../components/resource-actions'
import {
  Empty,
  ErrorNotice,
  Loading,
  LoadMore,
  PageHeader,
  Panel,
} from '../components/ui'
import { useAction } from '../hooks/use-api'
import { usePaged } from '../hooks/use-paged'

export function CustomersPage() {
  const { t } = useI18n()
  const navigate = useNavigate()
  const { client, session } = useSession()
  const [editor, setEditor] = useState<Customer | 'new' | null>(null)
  const [selected, setSelected] = useState<Customer | null>(null)
  const [search, setSearch] = useState('')
  const customers = usePaged<Customer>('/v1/customers')
  const remove = useAction(async (id: string) => {
    await client.deleteCustomer(id)

    if (selected?.id === id) {
      setSelected(null)
    }
  })
  const filtered =
    customers.items.filter((c) =>
      `${c.id} ${c.name} ${c.external_customer_id || ''} ${c.email || ''}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) || []

  return (
    <>
      <PageHeader
        action={
          <Button
            disabled={!session?.tenantId}
            onClick={() => setEditor('new')}
            size="default"
            variant="default"
          >
            <Plus size={16} /> {t('customers.new')}
          </Button>
        }
        description={t('customers.description')}
        title={t('customers')}
      />
      <Panel
        action={
          <div className="search-input">
            <Search size={15} />
            <Input
              aria-label={t('customers.search')}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('customers.searchPlaceholder')}
              value={search}
            />
          </div>
        }
        className="resource-table"
        title={`${customers.items.length} ${customers.items.length === 1 ? 'customer' : 'customers'}`}
      >
        <ErrorNotice error={customers.error || remove.error} />
        {customers.isLoading && <Loading variant="table" />}
        {filtered.length ? (
          <div className="table-scroll">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('customers')}</TableHead>
                  <TableHead>{t('customers.externalId')}</TableHead>
                  <TableHead>{t('customers.identifier')}</TableHead>
                  <TableHead className="text-right">
                    <span className="sr-only">Acciones</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((c) => (
                  <TableRow key={c.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <span className="resource-avatar">
                          <Building2 className="size-4" />
                        </span>
                        <div>
                          <button
                            className="resource-name"
                            onClick={() =>
                              void navigate({
                                to: '/customers/$id',
                                params: { id: c.id },
                              })
                            }
                            type="button"
                          >
                            {c.name}
                          </button>
                          <small>{c.email || t('customers.noEmail')}</small>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <code>{c.external_customer_id || '-'}</code>
                    </TableCell>
                    <TableCell className="whitespace-nowrap">
                      <code title={c.id}>
                        {c.id.slice(0, 12)}…{c.id.slice(-6)}
                      </code>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center justify-end gap-2">
                        <Button
                          disabled={!permissions(session).canWrite}
                          onClick={() => setSelected(c)}
                          size="sm"
                          variant="outline"
                        >
                          <WhatsAppIcon />
                          {t('customers.connect')}
                        </Button>
                        <ResourceActions
                          actions={[
                            {
                              label: 'Ver templates',
                              onSelect: () =>
                                void navigate({
                                  to: '/customers/$id',
                                  params: { id: c.id },
                                  search: { tab: 'templates' },
                                }),
                            },
                            {
                              label: t('customers.edit'),
                              icon: <Pencil />,
                              onSelect: () => setEditor(c),
                            },
                          ]}
                          destructive={{
                            label: t('customers.delete'),
                            description: `${t('customers.delete')}: ${c.name}. ${t('customers.deleteDescription')}`,
                            disabled: remove.isPending,
                            onConfirm: () => remove.mutateAsync(c.id),
                          }}
                          name={c.name}
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          !(customers.isLoading || customers.error) && (
            <Empty title={search ? t('noResults') : t('customers.none')}>
              {t('customers.noneDescription')}
            </Empty>
          )
        )}
      </Panel>
      <LoadMore
        available={customers.hasNextPage}
        busy={customers.isFetchingNextPage}
        load={() => {
          void customers.fetchNextPage()
        }}
      />
      {selected && (
        <CustomerOnboarding
          customer={selected}
          key={selected.id}
          onClose={() => setSelected(null)}
        />
      )}
      {editor && (
        <CustomerEditor
          customer={editor === 'new' ? undefined : editor}
          onClose={() => setEditor(null)}
        />
      )}
    </>
  )
}
