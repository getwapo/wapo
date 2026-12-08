import { WapoAuthClient } from '@nubea-ecomm/wapo-sdk'
import { Link, useNavigate } from '@tanstack/react-router'
import { Button } from '@wapo/ui/button'
import { useState } from 'react'
import { useI18n } from '../app/i18n'
import { useSession } from '../app/session-context'
import { AuthLayout } from '../components/auth-layout'
import { ErrorNotice } from '../components/ui'
import { LoginPage } from './login-page'

export function JoinProjectPage() {
  const { t } = useI18n()
  const { session, refreshAccess, disconnect } = useSession()
  const navigate = useNavigate()
  const [acceptedProject, setAcceptedProject] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  if (!session) {
    return <LoginPage description={t('auth.joinHelp')} />
  }

  async function accept() {
    if (!session) {
      return
    }

    setBusy(true)
    setError(null)

    try {
      const token =
        new URLSearchParams(window.location.search).get('token') || ''
      let project = acceptedProject

      if (!project) {
        const result = await new WapoAuthClient({
          baseUrl: session.url,
          apiKey: session.key,
        }).acceptProjectInvitation(token)

        project = result.data.project_id
        setAcceptedProject(project)
      }

      await refreshAccess(project)
      await navigate({ to: '/', search: {} })
    } catch (cause) {
      setError(cause)
    } finally {
      setBusy(false)
    }
  }

  return (
    <AuthLayout
      description={
        <>
          {t('auth.acceptAs')} {session.user?.email}
        </>
      }
      footer={<Link to="/">{t('auth.back')}</Link>}
      secondary={
        <Button
          onClick={disconnect}
          variant="ghost"
        >
          {t('signOut')}
        </Button>
      }
      title={t('auth.join')}
    >
      <ErrorNotice error={error} />
      <Button
        disabled={busy}
        onClick={() => void accept()}
      >
        {busy ? t('auth.accepting') : t('auth.accept')}
      </Button>
    </AuthLayout>
  )
}
