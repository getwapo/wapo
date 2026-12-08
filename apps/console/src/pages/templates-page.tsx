import type { Connection } from '@nubea-ecomm/wapo-sdk'
import { NativeSelect } from '@wapo/ui/native-select'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { TemplateList } from '../components/template-list'
import {
  Empty,
  ErrorNotice,
  Loading,
  LoadMore,
  PageHeader,
} from '../components/ui'
import { usePaged } from '../hooks/use-paged'

export function TemplatesPage() {
  const { t } = useI18n()
  const connections = usePaged<Connection>('/v1/connections?channel=whatsapp')
  const [chosen, setChosen] = useState('')
  const accounts = [
    ...new Map(
      connections.items
        .filter((connection) => connection.business_account_id)
        .map((connection) => [connection.business_account_id, connection]),
    ).values(),
  ]
  const selected =
    accounts.find((connection) => connection.id === chosen) || accounts[0]

  return (
    <>
      <PageHeader
        description={t('templates.description')}
        title={t('templates')}
      />
      <ErrorNotice error={connections.error} />
      {connections.isLoading && <Loading variant="table" />}
      {selected && (
        <>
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
          <TemplateList
            connection={selected}
            connectionId={selected.id}
            key={selected.id}
          />
        </>
      )}
      {!(connections.isLoading || connections.error || accounts.length) && (
        <Empty title={t('templates.noAccounts')}>
          {t('templates.noAccountsDescription')}
        </Empty>
      )}
      <LoadMore
        available={connections.hasNextPage}
        busy={connections.isFetchingNextPage}
        load={() => void connections.fetchNextPage()}
      />
    </>
  )
}
