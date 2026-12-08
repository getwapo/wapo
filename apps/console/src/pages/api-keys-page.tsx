import type { ApiKey, Page } from '@nubea-ecomm/wapo-sdk'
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
import { Check, Copy, KeyRound } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { ResourceActions } from '../components/resource-actions'
import {
  Empty,
  ErrorNotice,
  Field,
  Loading,
  PageHeader,
  Panel,
  Status,
} from '../components/ui'
import { useAction, useApi } from '../hooks/use-api'
import { dateLabel } from '../lib/message-format'

export function ApiKeysPage() {
  const { t } = useI18n()
  const { client, session } = useSession()
  const [name, setName] = useState('')
  const [revealed, setRevealed] = useState('')
  const [copied, setCopied] = useState(false)
  const keys = useApi<Page<ApiKey>>('/v1/api_keys')
  const create = useAction(async () => {
    const result = await client.createApiKey(name)

    setRevealed(result.data.key || '')
    setName('')
    setCopied(false)
  })
  const revoke = useAction((id: string) => client.revokeApiKey(id))

  return (
    <>
      <PageHeader
        description={t('apiKeys.description')}
        title="API keys"
      />
      <Panel title={t('apiKeys.new')}>
        <form
          className="form-row"
          onSubmit={(e) => {
            e.preventDefault()
            create.mutate()
          }}
        >
          <Field label={t('apiKeys.integrationName')}>
            <Input
              maxLength={120}
              onChange={(e) => setName(e.target.value)}
              placeholder={t('apiKeys.placeholder')}
              required
              value={name}
            />
          </Field>
          <Button
            disabled={!session?.tenantId || create.isPending}
            size="default"
            variant="default"
          >
            <KeyRound size={15} />{' '}
            {create.isPending ? t('apiKeys.creating') : t('apiKeys.create')}
          </Button>
        </form>
        <ErrorNotice error={create.error} />
        {revealed && (
          <div className="secret-result">
            <b>{t('apiKeys.oneTime')}</b>
            <div>
              <code>{revealed}</code>
              <Button
                aria-label="Copiar clave"
                onClick={() => {
                  void navigator.clipboard
                    .writeText(revealed)
                    .then(() => setCopied(true))
                    .catch(() => setCopied(false))
                }}
                size="icon-sm"
                variant="ghost"
              >
                {copied ? <Check size={17} /> : <Copy size={17} />}
              </Button>
            </div>
            <Button
              onClick={() => setRevealed('')}
              size="default"
              variant="link"
            >
              {t('apiKeys.hide')}
            </Button>
          </div>
        )}
      </Panel>
      <Panel
        className="resource-table"
        title={t('apiKeys.projectKeys')}
      >
        <ErrorNotice error={keys.error || revoke.error} />
        {keys.isLoading && <Loading variant="table" />}
        {keys.data?.data.length ? (
          <div className="table-scroll">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('name')}</TableHead>
                  <TableHead>{t('apiKeys.prefix')}</TableHead>
                  <TableHead>{t('common.created')}</TableHead>
                  <TableHead>{t('common.status')}</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>
              <TableBody>
                {keys.data.data.map((k) => (
                  <TableRow key={k.id}>
                    <TableCell>
                      <b>{k.name}</b>
                    </TableCell>
                    <TableCell>
                      <code>{k.prefix || 'bootstrap'}…</code>
                    </TableCell>
                    <TableCell>{dateLabel(k.created_at)}</TableCell>
                    <TableCell>
                      <Status
                        label={k.revoked_at ? 'Revocada' : undefined}
                        value={k.revoked_at ? 'revoked' : 'active'}
                      />
                    </TableCell>
                    <TableCell>
                      {!k.revoked_at && (
                        <ResourceActions
                          destructive={{
                            label: t('apiKeys.revoke'),
                            description: t('apiKeys.revokeDescription'),
                            disabled: revoke.isPending,
                            onConfirm: async () => {
                              await revoke.mutateAsync(k.id)
                              await keys.refetch()
                            },
                          }}
                          name={k.name}
                        />
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          !(keys.isLoading || keys.error) && (
            <Empty title={t('apiKeys.none')}>
              {t('apiKeys.noneDescription')}
            </Empty>
          )
        )}
      </Panel>
      <p className="hint">
        Cada clave tiene acceso completo a un proyecto. Las claves de proyecto
        no pueden administrar otros proyectos.
      </p>
    </>
  )
}
