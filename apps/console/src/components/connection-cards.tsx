import type { Connection } from '@nubea-ecomm/wapo-sdk'
import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { MessageCircle, Pencil } from 'lucide-react'
import type { ReactNode } from 'react'
import { useI18n } from '../app/i18n'
import { compactID, connectionTypeKey } from './connection-display'
import { WhatsAppIcon } from './icons/whatsapp-icon'
import { Status } from './ui'

export function ConnectionCards({
  connections,
  customerNames,
  canWrite,
  onEdit,
  actions,
}: {
  connections: Connection[]
  customerNames: Map<string, string>
  canWrite: boolean
  onEdit: (connection: Connection) => void
  actions: (connection: Connection) => ReactNode
}) {
  const { t } = useI18n()

  return (
    <div className="connection-grid">
      {connections.map((connection) => {
        const title =
          connection.name || connection.display_phone_number || 'WhatsApp'
        const customer =
          customerNames.get(connection.customer_id || '') ||
          t('connections.project')

        return (
          <article
            className="connection-card"
            key={connection.id}
          >
            <div className="connection-card-header">
              <div className="flex min-w-0 items-center gap-3">
                <span className="channel-avatar whatsapp size-10">
                  <WhatsAppIcon size={21} />
                </span>
                <div className="min-w-0">
                  <Link
                    className="block truncate font-semibold text-sm hover:underline"
                    params={{ id: connection.id }}
                    to="/connections/$id"
                  >
                    {title}
                  </Link>
                  <p className="mt-0.5 truncate">
                    {t(connectionTypeKey(connection))}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <Status value={connection.status} />
                {actions(connection)}
              </div>
            </div>
            <div className="connection-card-body">
              {connection.credential_status === 'expired' && (
                <Link
                  className="connection-alert danger"
                  params={{ id: connection.id }}
                  search={{ tab: 'health' }}
                  to="/connections/$id"
                >
                  <span>{t('connections.tokenExpired')}</span>
                  <span>{t('connections.renew')} →</span>
                </Link>
              )}
              {connection.credential_status !== 'expired' &&
                (connection.health_status === 'error' ||
                  connection.health_status === 'warning') && (
                  <Link
                    className={`connection-alert ${connection.health_status === 'error' ? 'danger' : 'warning'}`}
                    params={{ id: connection.id }}
                    search={{ tab: 'health' }}
                    to="/connections/$id"
                  >
                    <span>
                      {connection.health_issues || 1}{' '}
                      {connection.health_issues === 1
                        ? t('connections.issue')
                        : t('connections.issues')}
                    </span>
                    <span>{t('connections.review')} →</span>
                  </Link>
                )}
              <div className="connection-summary">
                <div>
                  <span>{t('connections.customer')}</span>
                  <strong title={customer}>{customer}</strong>
                </div>
                <div>
                  <span>{t('connections.number')}</span>
                  <strong>
                    {connection.display_phone_number ||
                      connection.external_id ||
                      t('connections.noNumber')}
                  </strong>
                </div>
              </div>
              <div className="connection-identifiers">
                <div>
                  <span>{t('connections.phoneId')}</span>
                  <code title={connection.external_id}>
                    {compactID(connection.external_id || '—')}
                  </code>
                </div>
                <div>
                  <span>{t('connections.connection')}</span>
                  <code title={connection.id}>{compactID(connection.id)}</code>
                </div>
              </div>
            </div>
            <div className="connection-card-footer">
              <Button
                asChild
                size="sm"
                variant="outline"
              >
                <Link
                  params={{ id: connection.id }}
                  to="/connections/$id"
                >
                  {t('connections.viewDetail')}
                </Link>
              </Button>
              <Button
                asChild
                size="sm"
                variant="outline"
              >
                <Link
                  search={{ connection: connection.id }}
                  to="/inbox"
                >
                  <MessageCircle />
                  {t('connections.chats')}
                </Link>
              </Button>
              {canWrite && (
                <Button
                  onClick={() => onEdit(connection)}
                  size="sm"
                  variant="outline"
                >
                  <Pencil />
                  {t('connections.editAction')}
                </Button>
              )}
            </div>
          </article>
        )
      })}
    </div>
  )
}
