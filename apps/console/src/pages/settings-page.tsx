import { Link } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { permissions } from '../app/permissions'
import { useSession } from '../app/session-context'
import { NotificationSettingsPanel } from '../components/notification-settings'
import { PreferenceControls } from '../components/preference-controls'
import { ProjectSettings } from '../components/project-settings'
import { PageHeader, Panel } from '../components/ui'
import { WhatsAppSettings } from '../components/whatsapp-settings'

export function SettingsPage() {
  const { t } = useI18n()
  const [tab, setTab] = useState('project')
  const { session } = useSession()

  return (
    <>
      <PageHeader
        description={t('settings.description')}
        title={t('settings')}
      />
      <div
        aria-label={t('settings')}
        className="mb-6 flex flex-wrap gap-1 border-b pb-2"
        role="tablist"
      >
        {[
          ['project', t('project')],
          ['whatsapp', t('settings.whatsapp')],
          ['notifications', t('notifications.title')],
          ['api', t('settings.api')],
          ['preferences', t('preferences.title')],
        ].map(([value, label]) => (
          <Button
            aria-controls={`panel-${value}`}
            aria-selected={tab === value}
            id={`settings-${value}`}
            key={value}
            onClick={() => setTab(value)}
            role="tab"
            type="button"
            variant={tab === value ? 'secondary' : 'ghost'}
          >
            {label}
          </Button>
        ))}
      </div>
      <div
        aria-labelledby={`settings-${tab}`}
        id={`panel-${tab}`}
        role="tabpanel"
      >
        {tab === 'project' && <ProjectSettings />}
        {tab === 'whatsapp' && <WhatsAppSettings />}
        {tab === 'notifications' && <NotificationSettingsPanel />}
        {tab === 'preferences' && (
          <Panel title={t('preferences.title')}>
            <p className="mb-5 text-muted-foreground text-sm">
              {t('preferences.description')}
            </p>
            <div className="max-w-md">
              <PreferenceControls />
            </div>
          </Panel>
        )}
        {tab === 'api' && (
          <div className="overview-grid">
            <Panel title={t('settings.activeProject')}>
              <dl className="settings-list">
                <dt>{t('settings.instance')}</dt>
                <dd>{session?.url}</dd>
                <dt>{t('project')}</dt>
                <dd className="mono">
                  {session?.tenantId || t('settings.noneSelected')}
                </dd>
                <dt>{t('settings.role')}</dt>
                <dd>
                  {session?.role === 'operator'
                    ? 'Operador global'
                    : t('settings.projectAccess')}
                </dd>
              </dl>
            </Panel>
            <Panel title={t('settings.integrate')}>
              <p className="muted">{t('settings.integrateDescription')}</p>
              <pre className="code-block">{`curl ${session?.url}/v1/customers -H "X-API-Key: <tu-api-key>"`}</pre>
              {permissions(session).canManageProject && (
                <Button
                  asChild
                  size="sm"
                  variant="outline"
                >
                  <Link to="/api-keys">{t('settings.manageKeys')}</Link>
                </Button>
              )}
            </Panel>
            <Panel title={t('settings.publicApi')}>
              <p className="muted">{t('settings.referenceDescription')}</p>
              <div className="row-actions">
                <Button
                  asChild
                  size="default"
                  variant="outline"
                >
                  <a
                    href={`${session?.url}/docs`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    {t('settings.documentation')} <ExternalLink size={14} />
                  </a>
                </Button>
                <Button
                  asChild
                  size="default"
                  variant="outline"
                >
                  <a
                    href={`${session?.url}/openapi.json`}
                    rel="noreferrer"
                    target="_blank"
                  >
                    OpenAPI JSON <ExternalLink size={14} />
                  </a>
                </Button>
              </div>
            </Panel>
          </div>
        )}
      </div>
    </>
  )
}
