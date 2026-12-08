import type { Connection, Customer } from '@nubea-ecomm/wapo-sdk'
import { Link, useNavigate, useParams, useSearch } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { NativeSelect } from '@wapo/ui/native-select'
import { ArrowLeft, MessagesSquare } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { BusinessProfile } from '../components/business-profile'
import { ConnectionHealth } from '../components/connection-health'
import { CustomerMetrics } from '../components/customer-metrics'
import { WhatsAppIcon } from '../components/icons/whatsapp-icon'
import { TemplateList } from '../components/template-list'
import {
  Empty,
  ErrorNotice,
  Loading,
  LoadMore,
  PageHeader,
  Panel,
  Status,
} from '../components/ui'
import { useApi } from '../hooks/use-api'
import { usePaged } from '../hooks/use-paged'

export function EntityDetailPage({
  kind,
}: {
  kind: 'customers' | 'connections'
}) {
  const { t } = useI18n()
  const { id = '' } = useParams({ strict: false })
  const search = useSearch({ strict: false })
  const navigate = useNavigate()
  const entity = useApi<{ data: Customer & Connection }>(
    `/v1/${kind}/${encodeURIComponent(id)}`,
  )
  const related = usePaged<Connection>(
    kind === 'customers'
      ? `/v1/connections?customer_id=${encodeURIComponent(id)}`
      : '/v1/connections',
  )
  const [chosen, setChosen] = useState('')
  const current = entity.data?.data
  const connections =
    kind === 'connections' && current ? [current] : related.items
  const accounts = [
    ...new Map(
      connections
        .filter(
          (connection) =>
            connection.channel === 'whatsapp' && connection.business_account_id,
        )
        .map((connection) => [connection.business_account_id, connection]),
    ).values(),
  ]
  const selected =
    accounts.find((connection) => connection.id === chosen) || accounts[0]
  const tab = search.tab || 'overview'
  const tabs =
    kind === 'customers'
      ? [
          ['overview', t('detail.summary')],
          ['connections', t('connections')],
          ['templates', t('templates')],
        ]
      : [
          ['overview', t('detail.summary')],
          ['profile', t('businessProfile.tab')],
          ['health', t('detail.diagnostics')],
          ['templates', t('templates')],
        ]

  return (
    <>
      <Link
        className="mb-5 inline-flex items-center gap-2 text-muted-foreground text-xs hover:text-foreground"
        to={`/${kind}`}
      >
        <ArrowLeft className="size-3.5" />
        {kind === 'customers' ? t('customers') : t('connections')}
      </Link>
      <PageHeader
        description={
          kind === 'customers'
            ? t('detail.customerDescription')
            : t('detail.connectionDescription')
        }
        title={
          current?.name ||
          (kind === 'customers' ? 'Customer' : t('connections.connection'))
        }
      />
      <ErrorNotice error={entity.error} />
      {entity.isLoading && <Loading variant="settings" />}
      {current && (
        <>
          <div
            aria-label="Detalle"
            className="mb-6 flex gap-1 border-b pb-2"
            role="tablist"
          >
            {tabs.map(([value, label]) => (
              <Button
                aria-selected={tab === value}
                key={value}
                onClick={() =>
                  void navigate({ to: '.', search: { tab: value } })
                }
                role="tab"
                variant={tab === value ? 'secondary' : 'ghost'}
              >
                {label}
              </Button>
            ))}
          </div>
          {tab === 'overview' && (
            <>
              {kind === 'customers' && <CustomerMetrics customerId={id} />}
              <Panel title="Datos">
                <dl className="grid grid-cols-[120px_1fr] gap-4 text-sm">
                  <dt className="text-muted-foreground">{t('name')}</dt>
                  <dd>{current.name}</dd>
                  {kind === 'customers' ? (
                    <>
                      <dt className="text-muted-foreground">Email</dt>
                      <dd>{current.email || '-'}</dd>
                      <dt className="text-muted-foreground">ID externo</dt>
                      <dd>{current.external_customer_id || '-'}</dd>
                    </>
                  ) : (
                    <>
                      <dt className="text-muted-foreground">
                        {t('connections.number')}
                      </dt>
                      <dd>{current.display_phone_number || '-'}</dd>
                      <dt className="text-muted-foreground">
                        {t('common.status')}
                      </dt>
                      <dd>
                        <Status value={current.status} />
                      </dd>
                      <dt className="text-muted-foreground">Cuenta Meta</dt>
                      <dd className="font-mono text-xs">
                        {current.business_account_id || '-'}
                      </dd>
                    </>
                  )}
                </dl>
                {kind === 'connections' && (
                  <Button
                    asChild
                    className="mt-5"
                    size="sm"
                    variant="outline"
                  >
                    <Link
                      search={{ connection: id }}
                      to="/inbox"
                    >
                      <MessagesSquare />
                      Ver chats
                    </Link>
                  </Button>
                )}
              </Panel>
            </>
          )}
          {kind === 'connections' && tab === 'health' && (
            <ConnectionHealth
              customerId={current.customer_id}
              id={id}
              phoneNumberId={current.external_id}
            />
          )}
          {kind === 'connections' && tab === 'profile' && (
            <BusinessProfile connectionId={id} />
          )}
          {tab === 'connections' && (
            <Panel title="Conexiones">
              <ErrorNotice error={related.error} />
              {related.isLoading && <Loading />}
              {connections.map((connection) => (
                <div
                  className="flex items-center gap-3 border-b py-4 last:border-0"
                  key={connection.id}
                >
                  <WhatsAppIcon />
                  <Link
                    className="flex-1 font-medium text-sm hover:underline"
                    params={{ id: connection.id }}
                    to="/connections/$id"
                  >
                    {connection.name ||
                      connection.display_phone_number ||
                      'WhatsApp'}
                  </Link>
                  <Status value={connection.status} />
                  <Button
                    asChild
                    size="sm"
                    variant="outline"
                  >
                    <Link
                      params={{ id: connection.id }}
                      search={{ tab: 'templates' }}
                      to="/connections/$id"
                    >
                      Templates
                    </Link>
                  </Button>
                </div>
              ))}
              {!(related.isLoading || related.error || connections.length) && (
                <Empty title={t('detail.noConnections')} />
              )}
              <LoadMore
                available={related.hasNextPage}
                busy={related.isFetchingNextPage}
                load={() => void related.fetchNextPage()}
              />
            </Panel>
          )}
          {tab === 'templates' && (
            <>
              <ErrorNotice error={related.error} />
              {kind === 'customers' && related.isLoading && (
                <Loading variant="table" />
              )}
              {selected && (
                <>
                  {accounts.length > 1 && (
                    <div className="mb-5 max-w-sm">
                      <NativeSelect
                        aria-label="Cuenta de templates"
                        onChange={(event) => setChosen(event.target.value)}
                        value={selected.id}
                      >
                        {accounts.map((connection) => (
                          <option
                            key={connection.id}
                            value={connection.id}
                          >
                            {connection.name ||
                              connection.display_phone_number ||
                              'WhatsApp'}
                          </option>
                        ))}
                      </NativeSelect>
                    </div>
                  )}
                  <TemplateList
                    connection={selected}
                    connectionId={selected.id}
                    customerId={kind === 'customers' ? id : undefined}
                    key={selected.id}
                  />
                </>
              )}
              {!(related.isLoading || related.error || selected) && (
                <Empty title={t('detail.noAccounts')}>
                  {t('templates.noAccountsDescription')}
                </Empty>
              )}
              {kind === 'customers' && (
                <LoadMore
                  available={related.hasNextPage}
                  busy={related.isFetchingNextPage}
                  load={() => void related.fetchNextPage()}
                />
              )}
            </>
          )}
        </>
      )}
    </>
  )
}
