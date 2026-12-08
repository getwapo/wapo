import type { Connection, Page, ProjectEvent } from '@nubea-ecomm/wapo-sdk'
import { Link } from '@tanstack/react-router'
import { Badge } from '@wapo/ui/badge'
import { Button } from '@wapo/ui/button'
import { Skeleton } from '@wapo/ui/skeleton'
import { ArrowUpRight } from 'lucide-react'
import { lazy, Suspense } from 'react'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import type { ActivityPoint } from '../components/activity-chart'
import { WhatsAppIcon } from '../components/icons/whatsapp-icon'
import {
  Empty,
  ErrorNotice,
  Loading,
  PageHeader,
  Panel,
  Status,
} from '../components/ui'
import { useApi } from '../hooks/use-api'

const ActivityChart = lazy(() =>
  import('../components/activity-chart').then((module) => ({
    default: module.ActivityChart,
  })),
)

import { useI18n } from '../app/i18n'
import { dateLabel } from '../lib/message-format'

interface Overview {
  connections: number
  conversations: number
  customers: number
  delivered: number
  failed: number
  read: number
  received: number
  sent: number
  series: ActivityPoint[]
}

export function OverviewPage() {
  const { session } = useSession()
  const { t } = useI18n()
  const billing = permissions(session).role === 'billing'
  const overview = useApi<{ data: Overview }>('/v1/overview')
  const connections = useApi<Page<Connection>>('/v1/connections', {
    enabled: !billing,
  })
  const events = useApi<Page<ProjectEvent>>('/v1/events', { enabled: !billing })
  const d = overview.data?.data
  const stats = [
    {
      label: t('overview.sent'),
      value: d?.sent,
      detail: t('overview.last30Days'),
    },
    {
      label: t('overview.received'),
      value: d?.received,
      detail: t('overview.last30Days'),
    },
    {
      label: t('overview.delivered'),
      value: d?.sent ? `${((d.delivered / d.sent) * 100).toFixed(1)}%` : '-',
      detail: `${d?.delivered || 0} ${t('overview.messagesCount')}`,
    },
    {
      label: t('overview.read'),
      value: d?.sent ? `${((d.read / d.sent) * 100).toFixed(1)}%` : '-',
      detail: `${d?.read || 0} ${t('overview.messagesCount')}`,
    },
  ]

  return (
    <>
      <PageHeader
        action={
          <Button asChild>
            <Link to="/connections">
              <WhatsAppIcon />
              {t('overview.connectWhatsApp')} <ArrowUpRight size={15} />
            </Link>
          </Button>
        }
        description={t('overview.description')}
        title={t('overview')}
      />
      <ErrorNotice error={overview.error || connections.error} />
      {!session?.tenantId && (
        <Panel>
          <Empty title={t('overview.chooseProject')}>
            <Link
              className="text-link"
              to="/tenants"
            >
              {t('overview.manageProjects')} →
            </Link>
          </Empty>
        </Panel>
      )}
      <div className="section-caption">
        <span>{t('overview.messages')}</span>
        <Badge variant="outline">{t('overview.last30Days')} / UTC</Badge>
      </div>
      <section className="overview-metrics">
        <div className="stats-grid">
          {stats.map((s) => (
            <div
              className="stat-card"
              key={s.label}
            >
              <div>{s.label}</div>
              <strong>
                {overview.isLoading ? (
                  <Skeleton className="my-1 h-8 w-16" />
                ) : (
                  (s.value ?? '-')
                )}
              </strong>
              <small>{s.detail}</small>
            </div>
          ))}
        </div>
        <div className="chart-section">
          <h2>{t('overview.messagesByDay')}</h2>
          <p className="muted">{t('overview.volumeDescription')}</p>
          {overview.isLoading ? (
            <Loading variant="chart" />
          ) : (
            <Suspense fallback={<Loading variant="chart" />}>
              <ActivityChart series={d?.series || []} />
            </Suspense>
          )}
        </div>
      </section>
      {!billing && (
        <div className="overview-grid">
          <Panel
            action={
              <Link
                className="text-link"
                to="/connections"
              >
                {t('common.viewAll')} ↗
              </Link>
            }
            title={t('overview.connections')}
          >
            {connections.isLoading ? (
              <Loading />
            ) : connections.error ? null : connections.data?.data.length ? (
              connections.data.data
                .filter((c) => c.channel === 'whatsapp')
                .slice(0, 5)
                .map((c) => (
                  <div
                    className="list-row"
                    key={c.id}
                  >
                    <span className={`channel-avatar ${c.channel}`}>
                      <WhatsAppIcon size={18} />
                    </span>
                    <div className="grow">
                      <b>{c.name || c.display_phone_number || c.channel}</b>
                      <small>{`WhatsApp / ${c.connection_type || 'Cloud API'}`}</small>
                    </div>
                    <Status value={c.status} />
                  </div>
                ))
            ) : (
              <Empty
                icon={<WhatsAppIcon size={28} />}
                title={t('overview.noConnections')}
              >
                {t('overview.noConnectionsDescription')}
              </Empty>
            )}
          </Panel>
          <Panel
            action={
              <Link
                className="text-link"
                to="/events"
              >
                {t('common.viewAll')} ↗
              </Link>
            }
            title={t('overview.recentActivity')}
          >
            {events.isLoading ? (
              <Loading />
            ) : events.error ? (
              <ErrorNotice error={events.error} />
            ) : events.data?.data.length ? (
              events.data.data.slice(0, 5).map((e) => (
                <div
                  className="list-row"
                  key={e.id}
                >
                  <span className="event-dot" />
                  <div className="grow">
                    <b>{e.event}</b>
                    <small>{dateLabel(e.created_at)}</small>
                  </div>
                </div>
              ))
            ) : (
              <Empty title={t('overview.noEvents')}>
                {t('overview.noEventsDescription')}
              </Empty>
            )}
          </Panel>
        </div>
      )}
    </>
  )
}
